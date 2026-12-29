/* director.js — the film. Everything on screen is a function of story time T (seconds), so it
   plays forwards, backwards or paused; `clock` only adds idle life (blinks, breathing, drifting). */
(() => {
  const S = window.Story, { P, C, G, kit, toy, group, toon, seg, lerp, clamp, smooth, ease, pop, fade, rnd, track, col, Bear, INK } = S;
  const { sin, cos, abs, max, min, PI, tan, floor } = Math, T3 = THREE;
  const GAP = 12, X = (i) => i * GAP, SC = S.SCENES, rad = (d) => (d * PI) / 180;

  /* ---------- colour script: [ground, horizon, sky top, light, shade tint, key, ambient, night] ---------- */
  const PAL = [
    ['#93d38b', '#e3f7e0', '#79c9f0', '#fff4e0', '#e4e0f6', 0.46, 0.62, 0],
    ['#7fcbd8', '#d8f4f4', '#55b2e6', '#fff8ec', '#dcdcf6', 0.46, 0.62, 0],
    ['#ffcf5c', '#fff1c4', '#ffb547', '#fff6e0', '#f6ddea', 0.46, 0.63, 0],
    ['#ff9c98', '#ffe2d8', '#ff868c', '#fff2e4', '#f2dcf0', 0.46, 0.63, 0],
    ['#3f4590', '#7a6cc0', '#1c2052', '#aebcff', '#7f7fd0', 0.36, 0.46, 1],
    ['#c4aeea', '#ffe6d6', '#98a6f0', '#ffeedd', '#e2d6f6', 0.45, 0.62, 0],
    ['#ffae74', '#ffe9d0', '#ff9168', '#fff3e0', '#f2dbea', 0.46, 0.63, 0],
    ['#7ccfa8', '#dff7ea', '#4fbda0', '#fff8ea', '#d9e2f4', 0.46, 0.62, 0],
    ['#78b8f5', '#d8eeff', '#3888e6', '#fff8ec', '#dadff8', 0.46, 0.62, 0],
    ['#ff9ab4', '#ffe7ae', '#ff7da8', '#fff0d2', '#f6d8ec', 0.47, 0.63, 0],
  ].map((r) => r.map((v) => (typeof v === 'string' ? new T3.Color(v) : v)));

  const HSL = PAL.map((r) => r.slice(0, 3).map((c) => c.getHSL({}, T3.SRGBColorSpace)));
  function hue(out, a, b, n, k) { const p = HSL[a][n], q2 = HSL[b][n]; let d = q2.h - p.h; d -= Math.round(d); if (a === 8 && d < 0) d += 1; return out.setHSL((p.h + d * k + 1) % 1, lerp(p.s, q2.s, k), lerp(p.l, q2.l, k), T3.SRGBColorSpace); }

  /* ---------- camera: [t, x(station), dx, y, z, azimuth, elevation, height, min width, landscape shift, portrait lift] ---------- */
  const CAM = [
    [0, 0, 1.0, 1.62, 0, -14, 7, 4.7, 4.0, -1.7, 1.75], [2.6, 0, 0.5, 1.75, 0, -12, 8, 5.4, 4.6, -0.7, 1.4], [5.4, 0, 0, 1.9, 0, -4, 8, 5.7, 4.7, 0, 1.2], [11.6, 0, 0.1, 1.88, 0, 7, 7, 5.2, 4.6, 0, 1.2],
    [13.2, 0.55, 0, 1.6, 0, 20, 10, 5.6, 5.0, 0, 1.2], [14.9, 1, 0, 1.9, 0, 12, 10, 5.7, 4.8, 0, 1.2], [20.6, 1, 0.05, 1.86, 0, -5, 8, 5.2, 4.6, 0, 1.2],
    [21.9, 1.5, 0, 1.6, 0, -18, 9, 5.7, 5.0, 0, 1.2], [23.5, 2, 0, 1.92, 0, -14, 7, 5.8, 4.8, 0, 1.3], [29.2, 2, 0.05, 1.9, 0, 6, 5, 5.35, 4.6, 0, 1.3],
    [30.4, 2.5, 0, 1.6, 0, 18, 9, 5.7, 5.0, 0, 1.2], [32, 3, 0, 1.9, 0, 11, 9, 5.8, 4.8, 0, 1.3], [34.2, 3, 0, 1.95, 0, 4, 8, 5.5, 4.7, 0, 1.3], [37.9, 3, 0, 1.88, 0, -7, 7, 5.3, 4.6, 0, 1.3],
    [39.3, 3.5, 0.6, 1.6, 0, -20, 9, 5.7, 5.0, 0, 1.2], [41.2, 4, 0.3, 1.75, 0, 26, 9, 5.3, 4.5, -1.0, 1.5], [46.6, 4, 0.3, 1.85, 0, -14, 7, 5.0, 4.4, -1.2, 1.5], [48.4, 4, 0.3, 1.85, 0, -20, 8, 5.4, 4.5, -0.6, 1.4],
    [49.9, 4.6, 0, 1.6, 0, -16, 9, 5.8, 5.0, 0, 1.2], [51.6, 5, 0, 1.92, 0, -11, 8, 5.8, 4.8, 0, 1.3], [57.3, 5, 0, 1.88, 0, 8, 6, 5.25, 4.6, 0, 1.3],
    [58.8, 5.5, 0, 1.6, 0, 18, 9, 5.7, 5.0, 0, 1.2], [60.5, 6, 0, 1.92, 0, 12, 8, 5.8, 4.8, 0, 1.3], [65.8, 6, 0, 1.88, 0, -8, 7, 5.25, 4.6, 0, 1.3],
    [67.2, 6.5, 0, 1.6, 0, -18, 9, 5.7, 5.0, 0, 1.2], [69, 7, 0, 1.92, 0, -10, 8, 5.8, 4.8, 0, 1.3], [74.2, 7, 0, 1.88, 0, 7, 7, 5.25, 4.6, 0, 1.3],
    [75.7, 7.5, 0, 1.6, 0, 16, 9, 5.7, 5.0, 0, 1.2], [77.5, 8, 0, 2.05, 0, 8, 5, 6.0, 4.9, 0, 1.4], [80.8, 8, 0, 2.1, 0, -3, 3, 6.1, 4.9, 0, 1.5], [82.0, 8, 0, 2.5, 0, -5, 1, 6.4, 5.0, 0, 1.6],
    [83.4, 8, 0, 8.6, 0, -6, -3, 7.2, 5.0, 0, 0], [84.7, 8, 0.2, 17, 0, -5, -2, 7.6, 5.0, 0, 0], [86.2, 8.6, 0, 18, 0, 0, 0, 7.8, 5.0, 0, 0], [88.9, 9, 0, 2.3, 0, 0, 9, 6.3, 4.9, 0, 1.3],
    [92, 9, 0, 1.98, 0, -8, 7, 5.6, 4.7, 0, 1.3], [95.6, 9, 0, 1.98, 0, 9, 6, 5.5, 4.7, 0, 1.3], [98.4, 9, 0.3, 1.75, 0, 2, 6, 4.7, 4.6, -1.4, 1.0], [S.END, 9, 0.3, 1.7, 0, -3, 5, 4.3, 4.3, -1.35, 1.0],
  ].map((k) => [k[0], X(k[1]) + k[2], ...k.slice(3)]);
  const camAt = track(CAM);

  /* ---------- where the bears are: runs between marks ---------- */
  const SEP = [1.5, 1.72, 2.02, 1.95, 0, 2.02, 2.02, 2.02, 2.05, 1.95];
  const sep = (i, nar) => lerp(SEP[i], 1.2, nar);
  const mark = (i, side, n) => X(i) + side * sep(i, n);
  const runsC = (n) => [[0.8, 5.0, X(0) - 11, mark(0, -1, n)], [12.25, 14.5, null, mark(1, -1, n)], [21.25, 23.1, null, mark(2, -1, n)], [29.7, 31.6, null, mark(3, -1, n)],
    [49.8, 51.6, X(5) - 10.2, mark(5, -1, n)], [57.95, 60.0, null, mark(6, -1, n)], [66.4, 68.5, null, mark(7, -1, n)], [74.9, 77.0, null, mark(8, -1, n)], [85.5, 85.6, X(9) - 1.95, mark(9, -1, n)], [97.0, 98.3, null, X(9) + lerp(2.0, 1.22, n)]];
  const M5 = 0.5, M9 = 1.95;
  const runsM = (n) => [[-2, -1, X(0) + 1.5, mark(0, 1, n)], [12.1, 14.3, null, mark(1, 1, n)], [21.1, 22.95, null, mark(2, 1, n)], [29.55, 31.45, null, mark(3, 1, n)],
    [38.4, 40.5, null, X(4) + M5], [48.75, 51.1, null, mark(5, 1, n)], [57.8, 59.85, null, mark(6, 1, n)], [66.25, 68.35, null, mark(7, 1, n)], [74.75, 76.9, null, X(8) + lerp(M9, 1.2, n)], [85.5, 85.6, X(9) + 1.95, mark(9, 1, n)], [96.7, 98.0, null, X(9) + lerp(0.05, -0.62, n)]];
  function where(runs, T, face) {
    let x = runs[0][2], run = 0, phase = 0, dir = 1, last = x;
    for (const [a, b, from, to] of runs) {
      const x0 = from === null ? last : from; if (T < a) { break; }
      const u = seg(T, a, b), e = smooth(u) * 0.75 + u * 0.25; x = lerp(x0, to, e); last = to; dir = Math.sign(to - x0) || 1;
      if (b - a < 0.2) { run = 0; continue; }
      phase = abs(x - x0) * S.STRIDE; run = smooth(seg(T, a, a + 0.2)) * (1 - smooth(seg(T, b - 0.25, b)));
    }
    return { x, run, phase, dir, yaw: lerp(face, dir * 1.28, run) };
  }
  const floorY = (x) => { const i = Math.round(x / GAP), d = abs(x - X(i)); return 0.14 * (1 - smooth(seg(d, 3.45, 3.75))); };

  /* ---------- acting ---------- */
  const q = (s) => s.trim().split(/\s*;\s*/).filter(Boolean).map((r) => { const [t, p, d] = r.split(' '); return { t: +t, p, d: d ? +d : 0.6 }; });
  const POSE_C = q(`0 offer; 5.25 toss .4; 5.95 pray; 12.2 run .3; 14.45 stand; 14.8 chin; 21.2 run .3; 23.05 stand; 23.4 pray; 29.65 run .3; 31.5 stand; 31.9 pray; 36.6 bow .6; 37.6 pray; 38.3 wave; 46 run .1;
    51.45 stand .2; 51.7 magnify; 57.6 run .4; 59.95 stand; 60.25 chin; 66.2 run .3; 68.4 stand; 68.75 pray; 74.7 run .3; 76.9 stand; 77.35 fist; 80.5 cheer; 84 thumbs .4; 92.6 cheer .4; 93.6 thumbs; 96.9 run .2; 98.2 pray`);
  const POSE_M = q(`0 wave; 5.2 stand; 6.2 hold .5; 7.7 gasp .35; 8.15 heart; 12.05 run .3; 14.25 stand; 17.85 thumbs; 21.0 run .3; 22.9 stand; 24.4 showL; 26.05 point; 29.45 run .3; 31.4 stand; 34.3 gasp .4; 35.0 clasp .6; 36.5 claspBow .6; 37.6 clasp; 38.25 run .3;
    40.55 type .4; 47.5 cheer .5; 48.65 run .3; 51.0 stand; 52.0 show; 53.9 clasp; 57.7 run .3; 59.8 stand; 62.75 ok; 66.1 run .3; 68.3 stand; 71.4 clasp; 72.6 claspBow .6; 73.8 clasp; 74.6 run .3; 76.85 type .4; 79.6 press .4; 80.25 type .3; 81.6 cheer .5; 84 cheer; 96.3 stand; 96.7 run .2; 98.0 gasp .3; 98.35 heart`);
  /* [t, eyes, mouth 0..1, brow angle, brow height] */
  const FACE_C = [[0, 'open', 0.45, 0, 0], [5.9, 'open', 0.6, 0, 0], [8.2, 'smile', 0.8, 0, 0.02], [12.2, 'open', 0.6, 0, 0], [14.8, 'open', 0.35, -0.25, 0.02], [18.6, 'open', 0.7, 0, 0.02], [23.3, 'open', 0.5, 0, 0], [26.4, 'smile', 0.8, 0, 0.02], [29.6, 'open', 0.6, 0, 0], [35.2, 'smile', 0.85, 0, 0.02], [37.6, 'open', 0.7, 0, 0], [51.5, 'open', 0.7, 0.1, 0], [57.6, 'open', 0.5, 0, 0], [60.2, 'open', 0.3, -0.25, 0.02], [63.6, 'smile', 0.75, 0, 0.02], [66.2, 'open', 0.5, 0, 0], [68.9, 'smile', 0.85, 0, 0.03], [71.8, 'open', 0.8, 0, 0], [77.2, 'open', 1, 0.2, 0.01], [80.9, 'smile', 1, 0, 0.03], [89.4, 'open', 0.95, 0, 0.02], [92.4, 'smile', 1, 0, 0.03], [97, 'open', 0.7, 0, 0], [98.6, 'smile', 0.8, 0, 0.02]];
  const FACE_M = [[0, 'open', 0.75, 0, 0.01], [5.3, 'open', 0.25, 0, 0], [7.6, 'open', 0.9, 0, 0.04], [8.3, 'open', 0.7, 0, 0.02], [10.2, 'smile', 0.7, 0, 0.02], [12, 'open', 0.6, 0, 0], [14.6, 'open', 0.2, 0, 0.01], [17.9, 'squint', 1, 0, 0.02], [21, 'open', 0.7, 0, 0], [23.2, 'open', 0.3, 0, 0], [26.1, 'open', 1, 0, 0.04], [29.4, 'open', 0.6, 0, 0], [34.35, 'open', 0.9, 0, 0.05], [35.1, 'closed', 0.1, 0, 0.01], [38.1, 'open', 0.8, 0, 0], [40.7, 'open', 0.35, 0.15, -0.005], [41.6, 'open', 0.8, 0, 0], [46.7, 'open', 0.4, 0.2, -0.005], [47.4, 'smile', 1, 0, 0.03], [48.6, 'open', 0.7, 0, 0], [51.2, 'open', 0.4, 0, 0], [54, 'open', 0.7, -0.35, 0.025], [57.7, 'open', 0.5, 0, 0], [60, 'open', 0.3, -0.1, 0.01], [62.8, 'squint', 1, 0, 0.02], [66, 'open', 0.6, 0, 0], [68.5, 'open', 0.2, -0.25, 0.02], [70.8, 'open', 0.85, 0, 0.04], [71.6, 'closed', 0.4, 0, 0.01], [74.6, 'open', 0.7, 0, 0], [77, 'open', 0.5, 0.15, 0], [80.5, 'open', 1, 0, 0.03], [89, 'open', 1, 0, 0.03], [93, 'smile', 1, 0, 0.03], [96.8, 'open', 0.7, 0, 0], [98.4, 'open', 0.6, 0, 0.02], [101, 'smile', 0.7, 0, 0.02]];
  /* extra head turn [t, yaw, pitch] */
  const LOOK_C = track([[0, 0, 0], [5, 0.15, 0], [8.2, 0.3, 0.02], [11.9, 0.1, 0], [15.2, -0.12, -0.2], [16.8, 0.2, -0.05], [20.8, 0.2, 0], [23.6, 0.1, 0], [25, 0.35, -0.02], [29, 0.25, 0], [32, 0.1, 0], [33.7, 0.4, -0.22], [34.6, 0.42, 0.12], [36, 0.3, 0], [38.4, 0.35, 0], [45, 0, 0], [51.4, 0, 0], [52.4, 0.35, 0], [54, 0.1, 0.02], [55.2, 0.3, 0], [57.4, 0.1, 0], [60.6, 0.12, -0.12], [61.6, 0.4, 0], [66, 0.2, 0], [69, 0.1, 0], [70, 0.4, 0.02], [71.6, 0.15, 0], [74, 0.1, 0], [77.4, 0, 0], [79.2, 0.3, -0.05], [80.9, 0.45, -0.1], [82.5, 0.4, -0.55], [84.5, 0.3, -0.5], [85.4, 0, 0], [89.6, 0.05, 0], [92.2, 0.25, 0], [96, 0, 0], [98.4, -0.35, 0.02], [S.END, -0.3, 0]]);
  const LOOK_M = track([[0, -0.05, 0], [1.6, -0.4, 0], [5, -0.35, 0], [6.4, -0.3, -0.1], [6.8, -0.1, 0.25], [7.6, 0, 0.22], [8, 0.1, -0.08], [9, 0.15, 0], [11.9, -0.1, 0], [14.6, -0.3, 0], [16, -0.35, -0.05], [17.7, -0.35, 0.05], [18.2, 0.12, 0], [20.8, 0, 0], [23.2, -0.3, 0], [25, -0.35, -0.02], [26, -0.1, -0.05], [26.6, 0.1, 0], [29, 0, 0], [32, -0.2, 0], [33.7, -0.4, -0.22], [34.6, -0.4, 0.12], [35.2, 0, 0.04], [38, 0, 0], [40.6, 0, 0.1], [41.6, 0.3, 0.02], [44.4, 0.3, 0], [45.2, -0.1, -0.05], [46.8, -0.05, 0.08], [47.6, 0.35, -0.06], [48.6, 0, 0], [51.4, -0.2, 0], [52.4, -0.4, 0], [54, 0.1, 0], [57.4, 0, 0], [60.4, -0.35, 0], [62.6, -0.3, 0], [63, 0.1, 0], [66, 0, 0], [68.8, -0.35, 0], [70.6, -0.35, 0], [71.8, 0.1, 0.03], [74.4, 0, 0], [77, 0, 0.1], [79.6, 0.1, 0.08], [80.6, 0.25, 0], [81.6, 0.1, -0.1], [82.5, -0.25, -0.5], [84.5, -0.2, -0.5], [85.4, 0, 0], [89.6, 0, 0], [92.4, 0.05, 0], [96, 0, 0], [98.2, 0, 0.1], [99, 0, 0], [S.END, 0.04, 0]]);
  const HOP_C = [[6.0, 0.12], [27.2, 0.16], [34.42, 0.1, 0.25], [37.0, 0], [63.9, 0.16], [69.0, 0.2], [70.3, 0.14], [77.45, 0.34], [78.0, 0.2], [80.7, 0.2], [81.4, 0.26], [89.8, 0.2], [92.7, 0.36], [93.3, 0.36], [94.5, 0.3], [95.1, 0.3]];
  const HOP_M = [[1.0, 0.14], [2.4, 0.14], [7.72, 0.36], [8.35, 0.08], [18.0, 0.3], [26.2, 0.34], [34.42, 0.16, 0.3], [47.6, 0.4], [54.2, 0.1], [62.95, 0.3], [64.7, 0.16], [70.9, 0.2], [81.7, 0.3], [82.3, 0.3], [89.4, 0.3], [90.1, 0.3], [90.8, 0.3], [92.0, 0.34], [93.0, 0.4], [93.6, 0.4], [94.2, 0.4], [94.8, 0.4], [95.4, 0.3], [98.35, 0.26]];
  function hop(list, T) {
    let y = 0, s = 1;
    for (const [t, h, d = 0.5] of list) { if (!h || T < t - 0.18 || T > t + d + 0.45) continue;
      if (T < t) s -= 0.085 * sin(PI * seg(T, t - 0.18, t)) ; else if (T < t + d) { const u = (T - t) / d; y = h * 4 * u * (1 - u); s += 0.07 * sin(PI * u); } else { const u = seg(T, t + d, t + d + 0.45); s -= 0.09 * sin(u * PI * 2.2) * (1 - u); } }
    return [y, s];
  }
  const cue = (list, T) => { let i = 0; while (i < list.length - 1 && T >= list[i + 1][0]) i++; return [list[i], list[max(0, i - 1)], seg(T, list[i][0], list[i][0] + 0.16)]; };
  const talk = (T, key) => { for (const s of SC) { const w = s[key]; if (w && T > w[0] + 0.1 && T < w[0] + 1.5) return true; } return false; };
  function act(bear, T, clock, o) {
    const [f, g, u] = cue(o.face, T), b = (clock + o.seed) % (3.4 + o.seed), bl = b < 0.14 ? sin((b / 0.14) * PI) : 0, change = f[1] !== g[1] ? 1 - abs(u * 2 - 1) : 0;
    bear.pose(o.poses, T); const [hy, sq] = hop(o.hops, T), lk = o.look(T), br = sin(clock * 2.1 + o.seed) * 0.006;
    let mouth = lerp(g[2], f[2], u); if (talk(T, o.key)) mouth = 0.3 + 0.7 * abs(sin(T * 10));
    bear.apply({ x: o.x, y: (bear.floor = o.y) + hy, z: o.z, yaw: o.yaw, run: o.run, phase: o.phase, head: o.head || [o.dir, 0], squash: sq + br * (1 - o.run), look: [lk[0] * (1 - o.run), lk[1]], tilt: sin(clock * 0.9 + o.seed) * 0.018, eyes: u < 0.5 && f[1] !== g[1] ? g[1] : f[1], blink: max(bl, change), mouth, brow: f[3], browY: f[4], air: hy, clock, L: o.L, R: o.R });
  }

  /* ---------- stage building ---------- */
  function build(scene) {
    const W = { scene }; W.C = new Bear('client'); W.M = new Bear('me'); scene.add(W.C.root, W.M.root);

    /* sky */
    W.sky = new T3.Mesh(new T3.SphereGeometry(90, 32, 24), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, fog: false,
      uniforms: { a: { value: new T3.Color() }, b: { value: new T3.Color() }, night: { value: 0 }, rays: { value: 0 }, t: { value: 0 }, ro: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: `uniform vec3 a,b; uniform float night,rays,t,ro; varying vec3 d;\n#include <common>
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        void main(){ vec3 n=normalize(d); float y=n.y; vec3 c=mix(a,b,smoothstep(-.02,.5,y));
          if(rays>0.){ vec2 p=vec2(atan(n.x,-n.z)-ro,y-.02); float r=length(p), g=atan(p.y,p.x); float k=smoothstep(.0,.06,sin(g*14.+t*.25)); c=mix(c,mix(c,vec3(1.,.93,.62),.55),k*rays*smoothstep(1.25,.05,r)); c=mix(c,vec3(1.,.95,.75),rays*.55*smoothstep(.5,0.,r)); }
          if(night>0.){ vec2 u=vec2(atan(n.x,-n.z)*22.,y*24.), id=floor(u), f=fract(u)-.5; float s=h(id); vec2 o=vec2(h(id+3.),h(id+7.))*.6-.3; float tw=.6+.4*sin(t*2.+s*40.); c+=night*step(.72,s)*smoothstep(.07*s,.0,length(f-o))*tw*smoothstep(.02,.15,y); }
          gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); W.sky.renderOrder = 50; W.sky.frustumCulled = false; scene.add(W.sky);
    const flat = (c) => new T3.MeshToonMaterial({ color: c, gradientMap: S.plain.gradientMap });
    W.ground = new T3.Mesh(new T3.PlaneGeometry(260, 160).rotateX(-PI / 2), flat('#fff')); W.ground.receiveShadow = true; scene.add(W.ground);
    W.path = new T3.Mesh(new T3.PlaneGeometry(GAP * 9 + 40, 2.7).rotateX(-PI / 2), flat('#fff')); W.path.position.set(X(4.5), 0.012, 0); W.path.receiveShadow = true; scene.add(W.path);
    /* hills */
    W.hillM = [flat('#fff'), flat('#fff')]; for (let l = 0; l < 2; l++) { const k = kit(); for (let i = 0; i < 16; i++) { const r = rnd(i + l * 40); k.add(G.ball(), '#ffffff', [-26 + i * 11 + r * 6, -1.2, l ? -30 - r * 6 : -19 - r * 4], [0, 0, 0], [7 + r * 5, (l ? 5.2 : 3.1) + r * 1.9, 5]); } const m = new T3.Mesh(k.geo(), W.hillM[l]); scene.add(m); }
    /* clouds */
    W.clouds = []; const cm = toon({ emissive: new T3.Color('#ffffff'), emissiveIntensity: 0.12 }); W.cloudM = cm;
    for (let i = 0; i < 26; i++) { const r = rnd(i + 90), high = i >= 16, m = new T3.Mesh(P.cloudGeo(), cm), s = high ? 1.1 + r * 1.3 : 0.9 + r * 0.9; m.scale.setScalar(s); m.userData.b = high ? [X(7.4) + rnd(i) * GAP * 2.4, 9 + (i - 16) * 1.35, -4 - r * 7] : [-14 + i * 9 + r * 4, 6.3 + rnd(i + 7) * 2.2, -13 - r * 6]; m.userData.s = r; W.clouds.push(m); scene.add(m); }

    /* stations */
    W.st = SC.map((_, i) => {
      const g = group(), k = kit(), base = '#' + PAL[i][0].clone().lerp(col('#ffffff'), i === 4 ? 0.3 : 0.62).getHexString(), rim = '#' + PAL[i][0].clone().lerp(col('#ffffff'), 0.25).getHexString();
      g.position.x = X(i); scene.add(g); k.add(G.cyl(3.72, 3.72, 0.09, 0.04, 72), rim, [0, 0, 0]); k.add(G.cyl(3.5, 3.5, 0.14, 0.05, 72), base, [0, 0, 0]);
      return { g, k, i };
    });
    const at = (i) => W.st[i].k;
    { const k = at(0); P.house(k, 0.85, -4.1); P.tree(k, -8.6, -5.2, 1.4); P.tree(k, 4.3, -6.4, 1.5, '#7fcf86'); P.bush(k, -0.6, -2.6, 0.42); P.bush(k, 2.9, -2.4, 0.62, '#7fcf86'); P.mailbox(k, 2.75, -0.9); [[-3.0, -1.2], [-2.75, -1.55], [3.1, 0.6], [-2.6, 1.7], [2.7, 1.75], [2.95, 1.45]].forEach(([x, z], j) => P.flower(k, x, z, [C.pink, C.sun, '#ffffff'][j % 3])); }
    { const k = at(1); P.parasol(k, 0, -1.75); P.plant(k, -3.0, -1.6, 1.2); P.plant(k, 3.0, -1.5, 1.35); P.tree(k, -4.0, -6.6, 1.35); P.tree(k, 4.8, -4.6, 1.5, '#7fcf9a'); P.bush(k, 1.9, -3.0, 0.6); P.bush(k, -2.2, -3.1, 0.55, '#7fcf9a'); const t = P.table(); t.position.set(0, 0.14, -0.25); const m1 = P.mug('#ffffff'), m2 = P.mug(C.pink); m1.position.set(-0.4, 0.79, -0.1); m2.position.set(0.36, 0.79, -0.05); W.st[1].g.add(t, m1, m2); }
    { const k = at(2); P.plant(k, -3.1, -1.4, 1.3); P.plant(k, 3.15, -1.3, 1.15); P.bush(k, -2.6, -3.0, 0.6); P.bush(k, 2.7, -3.1, 0.7, '#8fd07a'); P.tree(k, 5.0, -4.6, 1.4); P.tree(k, -5.0, -4.8, 1.55, '#8fd07a'); const e = kit(); e.add(G.box(0.1, 2.9, 0.1, 0.04), C.wood, [-0.95, 1.4, -1.75], [0, 0, -0.1]); e.add(G.box(0.1, 2.9, 0.1, 0.04), C.wood, [0.95, 1.4, -1.75], [0, 0, 0.1]); e.add(G.box(2.4, 0.1, 0.24, 0.04), C.bark, [0, 0.78, -1.6]); W.easel = e.mesh(); W.st[2].g.add(W.easel); }
    { const k = at(3); P.plant(k, -3.1, -1.5, 1.2); P.plant(k, 3.1, -1.5, 1.2); P.tree(k, -4.8, -4.4, 1.4, '#ffb7c4'); P.tree(k, 4.6, -4.5, 1.6, '#ffc6d0'); P.tree(k, 6.6, -6, 1.3, '#ffb7c4'); P.bush(k, -2.5, -3.0, 0.6, '#ffc6d0'); P.bush(k, 2.6, -3.0, 0.65, '#ffb7c4'); k.add(G.cyl(0.95, 0.9, 0.42, 0.08, 48), '#ffffff', [0, 0.12, -0.95]); k.add(G.cyl(0.99, 0.99, 0.09, 0.04, 48), C.sun, [0, 0.5, -0.95]); }
    { const k = at(4); P.tree(k, 4.4, -4.2, 1.5, '#5fae8a'); P.tree(k, -5.2, -4.6, 1.4, '#5fae8a'); P.bush(k, 2.8, -2.6, 0.6, '#5fae8a'); P.plant(k, 2.95, -0.4, 1.25); k.add(G.box(1.5, 0.1, 0.5, 0.04), C.wood, [2.1, 1.55, -2.3]); k.add(G.box(0.1, 1.5, 0.42, 0.03), C.bark, [1.5, 0.8, -2.3]); k.add(G.box(0.1, 1.5, 0.42, 0.03), C.bark, [2.7, 0.8, -2.3]); k.add(G.box(1.3, 0.08, 0.44, 0.03), C.wood, [2.1, 0.85, -2.3]); [[C.pink, .5], [C.sun, .44], [C.blue, .52], ['#ffffff', .4], [C.green, .48]].forEach(([c, h], j) => { k.add(G.box(0.13, h, 0.32, 0.02), c, [1.68 + j * 0.15, 0.89 + h / 2, -2.28]); k.add(G.box(0.13, h - .04, 0.32, 0.02), [C.violet, C.pink, '#ffffff', C.sun, C.blue][j], [1.95 + j * 0.15, 1.6 + h / 2, -2.28]); }); }
    { const k = at(5); P.tree(k, -4.7, -4.3, 1.4, '#a7d59a'); P.tree(k, 4.9, -4.5, 1.6, '#93cf9f'); P.bush(k, -2.6, -2.9, 0.6, '#a7d59a'); P.bush(k, 2.7, -2.9, 0.65, '#93cf9f'); P.plant(k, 3.15, -1.2, 1.2); [[-3.0, 0.9], [-3.2, 0.5], [3.1, 1.0]].forEach(([x, z], j) => P.flower(k, x, z, ['#ffffff', C.pink, C.sun][j])); }
    { const k = at(6); P.plant(k, -3.1, -1.4, 1.3); P.tree(k, 5.1, -4.6, 1.5, '#8fcf86'); P.tree(k, -5.0, -4.6, 1.35, '#8fcf86'); P.bush(k, 2.7, -3.0, 0.6, '#8fcf86'); k.add(G.box(0.95, 0.46, 0.5, 0.08), C.red, [2.95, 0.37, -1.15], [0, -0.3, 0]); k.add(G.box(0.4, 0.09, 0.1, 0.04), '#5b5a66', [2.95, 0.68, -1.15], [0, -0.3, 0]); }
    { const k = at(7); P.plant(k, -3.1, -1.4, 1.2); P.plant(k, 3.1, -1.4, 1.2); P.tree(k, -4.9, -4.4, 1.5); P.tree(k, 4.8, -4.6, 1.4, '#84d39a'); P.bush(k, -2.7, -3, 0.65); P.bush(k, 2.7, -3, 0.6, '#84d39a'); [[-3.0, 1.1], [3.0, 1.0], [3.2, 0.6]].forEach(([x, z], j) => P.flower(k, x, z, ['#ffffff', C.sun, C.pink][j])); }
    { const k = at(8); k.add(G.cyl(1.3, 1.15, 0.24, 0.06, 48), C.steel, [0, 0.12, -3.0]); k.add(G.cyl(0.8, 0.8, 0.08, 0.03, 48), C.sun, [0, 0.33, -3.0]); [-1, 1].forEach((s) => { k.add(G.box(0.14, 3.3, 0.14, 0.04), C.red, [s * 1.75, 1.7, -3.3]); for (let j = 0; j < 4; j++) k.add(G.box(0.62, 0.09, 0.1, 0.04), '#ffffff', [s * 1.48, 0.7 + j * 0.78, -3.3]); k.add(G.ball(), C.sun, [s * 1.75, 3.42, -3.3], [0, 0, 0], 0.13); }); P.bush(k, -3.4, -2.6, 0.6, '#8ed3a2'); P.bush(k, 3.5, -2.7, 0.65, '#8ed3a2'); [[-3.05, -0.7], [3.2, 1.3]].forEach(([x, z]) => { k.add(G.cyl(0.17, 0.045, 0.42, 0.02, 24), C.orange, [x, 0.17, z]); k.add(G.cyl(0.123, 0.092, 0.1, 0.01, 24), '#ffffff', [x, 0.29, z], [0, 0, 0], 1.03); k.add(G.box(0.42, 0.05, 0.42, 0.02), C.orange, [x, 0.17, z]); }); }
    { const k = at(9); k.add(G.cyl(2.2, 2.1, 0.3, 0.06, 64), '#ffffff', [0, 0.1, -3.35]); k.add(G.cyl(1.85, 1.75, 0.3, 0.06, 64), C.sun, [0, 0.36, -3.4]); P.tree(k, -6.4, -5.2, 1.5, '#ffd0dc'); P.tree(k, 5.6, -4.6, 1.6, '#ffd0dc'); P.bush(k, -3.5, -2.2, 0.62, '#ffe08a'); P.bush(k, 3.5, -2.2, 0.62, '#ffe08a'); [-1, 1].forEach((s) => k.add(G.cyl(0.07, 0.07, 4.9, 0.03), '#ffffff', [s * 3.35, 0, -2.4])); for (let j = 0; j < 13; j++) { const u = j / 12, x = lerp(-3.3, 3.3, u), y = 4.75 - 0.75 * 4 * u * (1 - u); k.add(G.cyl(0.02, 0.17, 0.3, 0.015, 3), [C.pink, C.sun, C.blue, C.green, '#ffffff'][j % 5], [x, y - 0.33, -2.38], [0, 0.52, 0], [1, 1, 0.35]); } k.add(S.stroke([...Array(13)].map((_, j) => { const u = j / 12; return [lerp(-3.35, 3.35, u), 4.78 - 0.75 * 4 * u * (1 - u), -2.4]; }), 0.018, '#ffffff')); }
    W.st.forEach((s) => s.g.add(s.k.mesh()));
    /* stepping stones and the banner's green arrows */
    W.arrows = []; for (let i = 0; i < 9; i++) { const k = kit(); [4.55, 6, 7.45].forEach((x, j) => k.add(G.cyl(0.5, 0.5, 0.07, 0.03, 40), '#ffffff', [x, 0, 0], [0, 0, 0], [j === 1 ? 1.25 : 1, 1, j === 1 ? 1.25 : 1])); const m = k.mesh(); m.position.x = X(i); const a = P.arrow(); a.position.set(X(i) + 6, 1.6, -1.9); scene.add(m, a); W.arrows.push({ m, a, i }); }

    /* story props */
    const add = (n, o, p) => { (p || scene).add(o); W[n] = o; o.visible = false; return o; };
    add('env', P.envelope()); add('heart', P.heart(), W.M.hip); add('q', P.question()); add('bulb', P.bulb()); add('service', P.service()); add('contract', P.contract()); add('stamp', P.stamp()); add('quote', P.quote());
    W.cards = ['goal', 'func', 'image'].map((k, i) => add('card' + i, P.card(k)));
    add('mag', P.magnifier(), W.C.hand(-1)); W.mag.position.set(0.02, 0.155, 0.112); W.mag.quaternion.setFromRotationMatrix(new T3.Matrix4().makeBasis(new T3.Vector3(0, 0, 1), new T3.Vector3(1, 0, 0), new T3.Vector3(0, 1, 0))); /* handle runs through the fist, thumb side up, glass facing out */
    W.pom = [-1, 1].map((s, i) => add('pom' + i, P.pompom(), W.M.hand(s))); W.pom.forEach((p) => p.position.set(0, 0.2, 0.06));
    W.spark = [[-1.02, 0.42, 1], [-1.0, -0.14, 0.9], [1.02, 0.46, 0.95], [1.0, -0.1, 1]].map((p, i) => { const m = add('sp' + i, P.star()); m.userData.p = p; return m; });
    W.burstL = add('burst', P.burst()); W.minis = [0, 1, 2, 3].map((i) => add('mh' + i, P.heart()));
    W.drops = [['#8fcdf6', 0], ['#8fcdf6', 1], ['#f0707c', 0], ['#f0707c', 1]].map(([c, j], i) => add('dr' + i, P.drop(c)));
    W.gears = [P.gear(C.steel), P.gear(C.sun, 8)].map((m, i) => add('gear' + i, m, W.st[6].g));
    [W.q, W.bulb, W.burst, ...W.spark, ...W.minis, ...W.drops, ...W.cards].forEach((o) => o.traverse((n) => { n.castShadow = false; }));
    /* desks */
    const mk = (i, x, z, yaw) => { const g = group(P.desk()), l = P.laptop(); l.position.set(0, 0.585, 0.0); l.scale.setScalar(0.9); g.add(l); const m = P.mug(C.pink); m.position.set(0.86, 0.555, -0.1); g.add(m); g.position.set(x, 0.14, z); g.rotation.y = yaw; W.st[i].g.add(g); return { g, l }; };
    W.desk5 = mk(4, 0, 0, 0); const lamp = P.lamp(); lamp.position.set(-0.98, 0.555, -0.2); W.desk5.g.add(lamp); W.desk9 = mk(8, 0, 0, 0);
    W.moon = new T3.Mesh(G.ball(), new T3.MeshBasicMaterial({ color: '#ffeeb0', fog: false })); W.moon.scale.setScalar(1.5); scene.add(W.moon);
    W.rocket = P.rocket(); W.rocket.scale.setScalar(1.18); W.st[8].g.add(W.rocket);
    /* smoke, confetti, fireworks */
    const inst = (geo, mat, n, line, w = 1) => { const m = new T3.InstancedMesh(geo, mat, n); m.frustumCulled = false; scene.add(m); let o = null; if (line) { o = new T3.InstancedMesh(geo, S.ink(line, w), n); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; scene.add(o); } return { m, o, n, show(v) { m.visible = v; if (o) o.visible = v; } }; };
    W.smoke = inst(new T3.SphereGeometry(1, S.lite ? 8 : 12, S.lite ? 6 : 9), new T3.MeshToonMaterial({ color: '#ffffff', gradientMap: S.plain.gradientMap, emissive: new T3.Color('#ffffff'), emissiveIntensity: 0.16 }), 100, '#b9c6dc', 0.8);
    const cols = ['#4b9fe8', '#6cc17c', '#f58d9b', '#ff9a3c', '#b79be8', '#ffd23f', '#ffffff', '#e8505b'].map((c) => new T3.Color(c));
    W.conf = inst(new T3.BoxGeometry(0.11, 0.075, 0.012), new T3.MeshToonMaterial({ gradientMap: S.plain.gradientMap, emissive: new T3.Color('#ffffff'), emissiveIntensity: 0.06 }), 620); for (let i = 0; i < 620; i++) W.conf.m.setColorAt(i, cols[i % 8]);
    W.fire = inst(P.starLo(), new T3.MeshBasicMaterial({ side: T3.DoubleSide }), 150); for (let i = 0; i < 150; i++) W.fire.m.setColorAt(i, cols[(floor(i / 30) * 3 + (i % 2) * 5) % 8]);

    /* light mode: soft discs under feet and props instead of a shadow map */
    const disc = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 4, 32, 32, 32); r.addColorStop(0, 'rgba(60,40,80,.42)'); r.addColorStop(0.65, 'rgba(60,40,80,.26)'); r.addColorStop(1, 'rgba(60,40,80,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new T3.CanvasTexture(c); })();
    const dg = new T3.PlaneGeometry(1, 1).rotateX(-PI / 2), dm = new T3.MeshBasicMaterial({ map: disc, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
    W.blobs = [0, 1].map(() => { const m = new T3.Mesh(dg, dm); m.scale.set(1.75, 1, 1.15); scene.add(m); return m; });
    /* light */
    W.hemi = new T3.HemisphereLight(); W.key = new T3.DirectionalLight(); W.key.castShadow = true; scene.add(W.hemi, W.key, W.key.target);
    W.glow = new T3.PointLight('#bfe0ff', 0, 5, 1.6); W.lampL = new T3.PointLight('#ffc27a', 0, 7, 1.7); if (!S.lite) scene.add(W.glow, W.lampL); W.confN = S.lite ? 240 : 620;
    scene.fog = new T3.Fog('#fff', 24, 70);
    return W;
  }

  /* ---------- per frame ---------- */
  const m4 = new T3.Matrix4(), qt = new T3.Quaternion(), eu = new T3.Euler(), v1 = new T3.Vector3(), v2 = new T3.Vector3(), v3 = new T3.Vector3(), c1 = new T3.Color(), camV = [];
  const put = (o, k, x, y, z, ry = 0, rz = 0, s = 1, rx = 0) => { o.visible = k > 0.002; if (!o.visible) return; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(max(0.001, k * s)); };
  const setI = (I, i, x, y, z, s, rx = 0, ry = 0, rz = 0) => { m4.compose(v3.set(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), v2.setScalar(max(s, 1e-4))); I.m.setMatrixAt(i, m4); };
  const SERV = track([[24, X(2) - 0.3, 1.8, -1.45, 0.06, 0.82], [30.5, X(2) - 0.3, 1.8, -1.45, 0.06, 0.82], [31, X(4) - 2.05, 2.05, -1.2, 0.22, 0.98], [48.8, X(4) - 2.05, 2.05, -1.2, 0.22, 0.98], [51.2, X(5), 1.98, -1.6, 0, 0.98], [57.9, X(5), 1.98, -1.6, 0, 0.98], [60.0, X(6), 1.85, -1.6, 0, 1], [66.35, X(6), 1.85, -1.6, 0, 1], [68.5, X(7), 1.85, -1.6, 0, 1], [74.85, X(7), 1.85, -1.6, 0, 1], [77, X(8), 2.1, -1.35, 0, 0.92], [78.2, X(8), 2.1, -1.35, 0, 0.92], [79.4, X(8), 1.95, -2.45, 0, 0.92], [86, X(9), 2.75, -2.7, 0, 1.28], [S.END, X(9), 2.75, -2.7, 0, 1.28]]);
  const fire = [[84.9, 8.3, 19.5, -7], [85.5, 9.0, 17.6, -8], [86.1, 8.6, 21, -7], [90, 8.72, 6.6, -9], [93, 9.32, 6.9, -9]];

  function frame(W, T, clock, cam, size) {
    const nar = size.aspect <= 0.8 ? 1 : 0, side = 0.34;
    /* --- light and colour --- */
    let i = 0; while (i < 9 && T >= SC[i + 1].at - 1.5) i++;
    let ia = max(0, i - 1), ib = i, k = i ? smooth(seg(T, SC[i].at - 1.5, SC[i].at + 0.5)) : 1;
    if (i === 9 || (i === 8 && T > 84.6)) { ia = 8; ib = 9; k = smooth(seg(T, 84.6, 88.4)); }
    if (i === 4) { k = smooth(seg(T, 38.8, 41)); } if (i === 5 || (i === 4 && T > 46.4)) { ia = 4; ib = 5; k = smooth(seg(T, 46.6, 50.6)); }
    const A = PAL[ia], B = PAL[ib], mix = (n) => (n < 3 ? hue(c1, ia, ib, n, k) : c1.copy(A[n]).lerp(B[n], k)), num = (n) => lerp(A[n], B[n], k), u = W.sky.material.uniforms, night = num(7);
    W.ground.material.color.copy(mix(0)); W.path.material.color.copy(mix(0)).lerp(col('#ffffff'), 0.3); u.a.value.copy(mix(1)); W.scene.fog.color.copy(c1); W.hillM[0].color.copy(mix(0)).lerp(mix(1), 0.25); W.hillM[1].color.copy(mix(0)).lerp(mix(1), 0.6);
    u.b.value.copy(mix(2)); u.night.value = night; u.t.value = clock; u.rays.value = smooth(seg(T, 86.5, 89)); 
    W.key.color.copy(mix(3)); W.key.intensity = num(5) * PI; W.hemi.color.set('#ffffff').lerp(mix(4), 0.35); W.hemi.groundColor.copy(mix(4)); W.hemi.intensity = (num(6) + (S.lite ? night * 0.14 : 0)) * PI;
    S.shared.rim.value.copy(mix(1)); S.shared.rimK.value = 0.1 + night * 0.4;

    /* --- camera --- */
    camAt(T, camV); let [cx, cy, cz, az, el, h, w, sx, py] = camV;
    const lim = (v) => min(v, cy + hh * 0.4 - 1.45); const hh = nar ? max(h * 1.55, (w * 1.05) / size.aspect) : max(h, (5.9 + abs(sx) * 0.9) / size.aspect); cx += sx * (1 - nar); cy += py * nar * clamp((hh / h - 1) / 0.85), dist = hh / (2 * tan(rad(cam.fov / 2)));
    az = rad(az * (1 - 0.35 * nar)); el = rad(el * 0.55); const sh = (fade(T, 34.38, 35.0, 0.12) * 0.07 + fade(T, 79.9, 82.6, 0.5) * 0.045), jx = sin(T * 71) * sh, jy = cos(T * 57) * sh;
    cam.position.set(cx + sin(az) * cos(el) * dist + jx, cy + sin(el) * dist + jy, cz + cos(az) * cos(el) * dist); cam.position.y = max(0.35, cam.position.y); cam.lookAt(cx + jx, cy + jy, cz);
    cam.near = max(1, dist - 14); cam.far = dist + 110; cam.aspect = size.aspect; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); W.scene.fog.near = dist + 9; W.scene.fog.far = dist + 62; W.sky.position.copy(cam.position); W.ground.position.x = cx; u.ro.value = -az;
    S.shared.ink.value = clamp((hh / size.h) * 1.35 * (size.h > 700 ? 1.15 : 1), 0.006, 0.022);
    W.key.target.position.set(cx - sx * (1 - nar), 1, 0); W.key.position.set(W.key.target.position.x - 4.2, 9, 6.6);
    const span = hh * size.aspect * 0.5 + 6.5; W.st.forEach((s) => { s.g.visible = abs(X(s.i) - cx) < span; }); W.arrows.forEach((a) => { const x = X(a.i) + 6; a.m.visible = abs(x - cx) < span; const t = SC[a.i + 1].at, p = a.i === 8 ? 0 : pop(T, t - 2.7, t + 0.6, 0.8, 0.5); put(a.a, abs(x - cx) < span ? p : 0, x + sin(clock * 3) * 0.08, 2.15 + 0.12 * abs(sin(T * 4)), -1.7, az + 0.25 * sin(clock * 1.3), 0, 1.05); });
    W.clouds.forEach((m) => { const b = m.userData.b; m.position.set(b[0] + sin(clock * 0.12 + m.userData.s * 9) * 0.6, b[1], b[2]); }); W.cloudM.emissiveIntensity = 0.12 * (1 - night);

    /* --- bears --- */
    const c = where(runsC(nar), T, side), m = where(runsM(nar), T, -side), yD5 = -0.42, yD9 = -0.5;
    const atDesk5 = T > 38 && T < 49.5, atDesk9 = T > 74 && T < 85; if (atDesk5) m.yaw = lerp(yD5, 1.28, m.run); if (atDesk9) m.yaw = lerp(yD9, 1.28, m.run); if (T > 96.5) { m.yaw = lerp(0.02, -1.2, m.run); c.yaw = lerp(-0.25, 1.28, c.run); }
    if (T > 87 && T < 96.5) { c.yaw = 0.18; m.yaw = -0.18; }
    const tp = (T > 40.6 && T < 47.4) || (T > 77 && T < 79.5) ? 1 : 0, KEYS = [0, 2, 1, 3, 2, 0, 3, 1], key = (s) => { const b = T * 5.2 + s, n = floor(b), u = b - n, hit = tp * sin(PI * u) ** 2, f = KEYS[((n % 8) + 8) % 8], tap = [0, 0, 0, 0]; tap[f] = hit; tap[(f + 1) % 4] = hit * 0.25; return { d: [(f - 1.5) * 0.014 * hit, 0.02 * (1 - hit) * tp, 0], tap }; };
    const wvC = fade(T, 38.4, 41, 0.3) * sin(T * 11) * 0.24, zC = -0.6 * smooth(seg(T, 96.7, 97.2)) - 0.35 * sin(PI * seg(T, 96.9, 98.3)), zMt = (t) => 0.6 * smooth(seg(t, 96.5, 97.15)), zM = zMt(T), zCt = (t) => -0.6 * smooth(seg(t, 96.7, 97.2)) - 0.35 * sin(PI * seg(t, 96.9, 98.3)); const way = (runs, zt) => { const e = 0.008, a = where(runs, T - e, 0).x, b = where(runs, T + e, 0).x, dz = zt(T + e) - zt(T - e), l = Math.hypot(b - a, dz); return l > 1e-5 ? [(b - a) / l, dz / l] : null; };
    if (T > 96.4) { c.head = way(runsC(nar), zCt); m.head = way(runsM(nar), zMt); }
    act(W.C, T, clock, { poses: POSE_C, face: FACE_C, look: LOOK_C, hops: HOP_C, key: 'ct', seed: 0.7, ...c, y: floorY(c.x), z: zC, R: { d: [wvC * 0.42, 0, 0], wag: -wvC * 0.55 } });
    const wv = T < 5.4 ? sin(clock * 7) * 0.22 * (1 - seg(T, 4.8, 5.3)) : 0;
    const chr = fade(T, 89, 96.4, 0.3), cR = { d: [0, sin(T * 9) * 0.12 * chr, 0] }, cL = { d: [0, -sin(T * 9) * 0.12 * chr, 0] };
    act(W.M, T, clock, { poses: POSE_M, face: FACE_M, look: LOOK_M, hops: HOP_M, key: 'mt', seed: 1.9, ...m, y: floorY(m.x), z: zM, L: tp ? key(0) : cL, R: tp ? key(0.5) : wv ? { d: [wv * 0.42, 0, 0], wag: -wv * 0.55 } : cR });
    const tight = lerp(1, 0.9, nar), cy0 = floorY(c.x), my0 = floorY(m.x), camYaw = az;
    /* a spot beside a bear's head, in camera-facing space */
    const by = (b, dx, dy, dz = 0.15) => [b.root.position.x + cos(camYaw) * dx * tight + sin(camYaw) * dz, b.root.position.y + 1.68 + dy, b.root.position.z - sin(camYaw) * dx * tight + cos(camYaw) * dz];

    /* sparkles: scenes 1,3,4,8,9,10 */
    const SPK = [[6.0, 11.7], [23.8, 29.2], [32.3, 36.4], [69.1, 74.2], [77.6, 81.4], [89.6, 95.6]];
    W.spark.forEach((s, j) => { let v = 0; for (const [a, b] of SPK) v = max(v, pop(T, a + j * 0.12, b)); const p = s.userData.p, q2 = by(W.C, p[0] * 0.98, p[1] + sin(clock * 2 + j) * 0.03 - 0.1), tw = 0.86 + 0.14 * sin(clock * 5 + j * 1.7); put(s, v * tw, q2[0], q2[1], q2[2], camYaw, (1 - v) * 1.5, 0.155 * p[2]); });
    /* orange burst: 2,5,7,9 on me */
    const BR = [[18.05, 20.8, -0.72, 0.62, 0.55], [42.0, 46.3, 0.8, 0.62, -0.65], [63.05, 65.9, -0.6, 0.78, 0.45], [80.7, 83.6, -0.72, 0.62, 0.55]]; W.burst.visible = false;
    BR.forEach(([a, b, dx, dy, rz]) => { const v = pop(T, a, b, 0.5); if (v > 0.01) { const p = by(W.M, dx, dy); put(W.burst, v * (1 + 0.06 * sin(clock * 9)), p[0], p[1], p[2], camYaw, rz, 1.05); } });
    /* floating hearts: 1, 2 and the finale */
    W.minis.forEach((o, j) => { let v = 0, dx = 0.98 + (j % 2) * 0.16, dy = 0.42 - j * 0.33; if (T < 13) v = j < 2 ? pop(T, 8.6 + j * 0.25, 11.8) : 0; else if (T < 22) { v = j === 0 ? pop(T, 18.4, 20.8) : 0; dx = 1.12; dy = 0.12; } else if (T > 98) { v = pop(T, 98.9 + j * 0.18, 999); dx = [-1.02, -1.26, -1.0, 1.0][j]; dy = [0.5, 0.12, -0.24, 0.72][j]; } const p = by(W.M, dx, dy + sin(clock * 1.8 + j * 2) * 0.05); put(o, v, p[0], p[1], p[2], camYaw, (j % 2 ? -0.2 : 0.22) + sin(clock * 1.4 + j) * 0.08, [0.36, 0.27, 0.3, 0.24][j]); });
    /* scene 1: the inquiry letter becomes the heart */
    { const f = seg(T, 5.45, 6.75), e = lerp(f, smooth(f), 0.7), on = T > 0.3 && T < 7.95; v1.set(0, 0, 0); const hold = (b, o) => { b.root.updateMatrixWorld(); return b.grip(-1, o).add(b.grip(1, v2)).multiplyScalar(0.5); }, ga = on && T < 5.95 ? hold(W.C, v1) : v1.set(c.x + sin(c.yaw) * 0.86, 1.3 + cy0, cos(c.yaw) * 0.86), hx = ga.x, hy = ga.y, hz = ga.z, gb = on && T > 5.35 ? hold(W.M, v3) : v3, tx = gb.x, ty = gb.y, tz = gb.z;
      put(W.env, on ? (1 - ease.in(seg(T, 7.75, 7.95))) * (1 + 0.25 * seg(T, 7.4, 7.9)) : 0, lerp(hx, tx, e), lerp(hy + 0.06, ty + 0.06, e) + sin(PI * f) * 0.8, lerp(hz, tz, e) + sin(PI * f) * 0.5, lerp(c.yaw, m.yaw, e), sin(PI * 2 * e) * 0.25 + (T > 7.3 ? sin(T * 60) * 0.06 : 0), 0.92, -0.15);
      const hv = T < 50 ? pop(T, 7.85, 11.9, 0.8) : pop(T, 98.25, 9999, 0.8), beat = 1 + 0.03 * max(0, sin(clock * 4.6)); W.heart.visible = hv > 0.01; W.heart.position.set(0, 0.83, 0.68); W.heart.scale.setScalar(max(0.001, hv * beat * 0.92)); }
    /* scene 2 */
    { const p = by(W.C, 0.62, 1.0, 0.1), v = pop(T, 15.15, 18.0); put(W.q, v, lerp(p[0], X(1) - 0.1, 0.75), lerp(2.85, 2.72, nar), 0.1, camYaw + sin(clock * 1.6) * 0.3, sin(clock * 2.2) * 0.1, lerp(0.86, 0.7, nar));
      W.cards.forEach((o, j) => { const t0 = 15.9 + j * 0.45, a = ease.out(seg(T, t0, t0 + 0.8)), b = ease.io(seg(T, 17.1 + j * 0.18, 17.9 + j * 0.18)), v2_ = pop(T, t0, 20.8 + j * 0.05, 0.7); const hx = c.x + 0.35, hy = 2.0, mx = X(1) + (j - 1) * lerp(0.62, 0.36, nar), my = lerp(1.55, 1.5, nar) + (j === 1 ? 0.16 : 0), ex = X(1) + (j - 1) * lerp(0.5, 0.34, nar), ey = 1.34; put(o, v2_, lerp(lerp(hx, mx, a), ex, b), lerp(lerp(hy, my, a), ey, b) + sin(PI * a) * 0.35 + sin(PI * b) * 0.3 + sin(clock * 1.7 + j) * 0.02, lerp(0.5, 0.05, a) + b * 0.05 * j, camYaw * 0.6 + b * PI * 2, (j - 1) * -0.1 * (1 - b * 0.4), lerp(0.62, 0.44, nar)); }); }
    /* scene 3 */
    { W.easel.visible = nar < 0.5; const v = pop(T, 26.35, 29.3), p = by(W.M, lerp(1.08, 0.72, nar), lerp(0.42, 0.72, nar), 0.2); put(W.bulb, v, p[0], p[1] + sin(clock * 2) * 0.03, p[2], camYaw, 0.16 + sin(clock * 1.7) * 0.05, lerp(0.95, 0.7, nar)); W.bulb.userData.glow.emissiveIntensity = 0.55 * seg(T, 26.6, 26.75) * (0.85 + 0.15 * sin(clock * 6)); W.bulb.userData.rays.scale.setScalar(max(0.001, pop(T, 26.7, 29.3) * (1 + 0.05 * sin(clock * 6))));
      const qv = pop(T, 25.35, 29.5); put(W.quote, qv, X(2) + lerp(0.8, 0.97, nar), lerp(1.98, lim(5), nar), -1.15, -0.12, -0.07 + sin(clock * 1.1) * 0.015, lerp(0.98, 1.05, nar)); }
    /* scene 4 */
    { const dv = pop(T, 32.0, 38.1), px = X(3), pz = lerp(-0.95, -0.95, nar), py2 = lerp(1.62, lim(4.95), nar), hit = seg(T, 34.3, 34.38), jolt = fade(T, 34.38, 34.9, 0.15) * sin(T * 40) * 0.02; put(W.contract, dv, px, py2 + jolt, pz, camYaw * 0.35, jolt, lerp(0.98, 1.12, nar)); W.contract.userData.mark.visible = T > 34.38;
      const s = lerp(0.98, 1.12, nar), tx = px + 0.3 * s, ty2 = py2 - 0.45 * s, sv = pop(T, 33.0, 35.3), back = T < 34.38 ? 1 - ease.in(hit) * 1 : ease.out(seg(T, 34.6, 35.1)); const wind = smooth(seg(T, 33.9, 34.25)) * 0.35; put(W.stamp, sv, tx + back * 0.25, ty2 + back * 0.55, pz + 0.12 + (back + (T < 34.38 ? wind * back : 0)) * 1.05, 0, 0, 0.8 * s, PI / 2 - back * 0.45); }
    /* scenes 5 & 9: desks */
    { const place = (d, st, mx, yaw) => { const f = 0.98; d.g.position.set(mx + sin(yaw) * f, 0.14, cos(yaw) * f); d.g.rotation.y = yaw; }; place(W.desk5, 4, M5, yD5); const dv = clamp(seg(T, 74, 76.4) * (1 - seg(T, 83.9, 84.1))); place(W.desk9, 8, lerp(M9, 1.2, nar), yD9); W.desk9.g.visible = dv > 0;
      const l5 = night * smooth(seg(T, 40, 41.2)); v1.set(0, 0.95, -0.12); W.desk5.g.updateMatrixWorld(); v1.applyMatrix4(W.desk5.g.matrixWorld); W.glow.position.copy(v1); W.glow.intensity = l5 * 0.8; v1.set(-0.7, 1.15, 0.1).applyMatrix4(W.desk5.g.matrixWorld); W.lampL.position.copy(v1); W.lampL.intensity = l5 * 1.7;
      const mu = seg(T, 39.5, 48.6); W.moon.visible = mu > 0 && mu < 1; if (W.moon.visible) { v1.set(lerp(-0.72, -0.6, nar), lerp(-0.1, lerp(0.7, 0.66, nar), sin(PI * mu)), 0.5).unproject(cam).sub(cam.position).normalize().multiplyScalar(60); W.moon.position.copy(cam.position).add(v1); W.moon.scale.setScalar(60 * tan(rad(12)) * lerp(0.15, 0.075, nar)); }
      }
    /* the service */
    { const o = SERV(T), U = W.service.userData, vis = T < 31 ? pop(T, 24.5, 29.45) : T < 80 ? smooth(seg(T, 41.9, 42.4)) * (1 - ease.in(seg(T, 78.5, 79.3))) : pop(T, 89.3, 97.0, 0.9);
      const port = T < 31 ? [X(2) - 0.6, lim(5), -1.2, 0.86] : T < 77.1 ? [o[0] + (T < 49 ? 2.35 * (1 - seg(T, 48.8, 51.2)) : 0), lim(5.2), -1.2, 1.12] : T < 80 ? [X(8), lerp(lim(5.2), 1.95, ease.io(seg(T, 78.2, 79.3))), lerp(-1.3, -2.45, seg(T, 78.2, 79.3)), 1] : [X(9), lim(5.15), -1.8, 1.2];
      const mv = fade(T, 48.8, 51.2, 0.5) + fade(T, 57.9, 60, 0.5) + fade(T, 66.35, 68.5, 0.5) + fade(T, 74.85, 77, 0.5); const s = lerp(o[4], port[3], nar) * vis * (1 - 0.12 * mv);
      W.service.visible = vis > 0.004; W.service.position.set(lerp(o[0], port[0], nar), lerp(o[1], port[1], nar) + sin(clock * 1.3) * 0.035 + mv * abs(sin(T * 9)) * 0.12, lerp(o[2], port[2], nar)); W.service.rotation.set(0, lerp(o[3], 0, nar) + sin(clock * 0.8) * 0.03 + ease.io(seg(T, 78.5, 79.3)) * PI * 2, mv * -0.08); W.service.scale.setScalar(max(0.001, s)); W.service.updateMatrixWorld();
      const wire = T < 31 ? 1 : 0; v1.set(0, 0.95, 0.1).applyMatrix4(W.desk5.g.matrixWorld); W.service.worldToLocal(v1);
      U.bl.forEach((b, j) => { let e = 1, arc = 0; if (T < 31) { e = ease.back(seg(T, 24.8 + j * 0.13, 25.2 + j * 0.13)); b.g.position.copy(b.home); } else { const t0 = 42.3 + j * 0.52, q3 = seg(T, t0, t0 + 0.75); e = ease.back(q3, 1.1); arc = sin(PI * q3); b.g.position.lerpVectors(v1, b.home, e); b.g.position.y += arc * 0.7; b.g.position.z += arc * 0.9; b.g.rotation.set(0, (1 - q3) * 5, arc * 0.5); b.m.castShadow = q3 >= 1; }
        let s2 = clamp(e, 0, 1.15); if (T < 31) b.g.rotation.set(0, 0, 0); b.mat.color.copy(b.c); if (wire) b.mat.color.lerp(col('#dfe3ec'), 0.86);
        if (j === 5 && !wire) { const fx = smooth(seg(T, 64.0, 64.35)), pp = T > 64 ? 1 + 0.3 * sin(PI * seg(T, 64, 64.5)) : 1; b.mat.color.set('#b7bdcb').lerp(b.c, fx); s2 *= lerp(0.72, 1.12, ease.back(seg(T, 64.0, 64.5))) * pp; }
        if (j === 1) b.g.children[1].visible = !wire; b.g.scale.setScalar(max(0.001, s2)); });
      const fr = T > 50 ? pop(T, 61.0, 64.0, 0.6) : 0; U.frame.visible = fr > 0.01; U.frame.scale.setScalar(max(0.001, fr * (1 + 0.06 * sin(T * 8)))); 
      const bv = pop(T, 51.7, 57.7); U.bar.visible = bv > 0.01; U.bar.scale.setScalar(max(0.001, bv)); U.fill.scale.x = max(0.03, 0.62 * ease.io(seg(T, 52.2, 54.2)));
      U.checks.forEach((o2, j) => { const v = T > 60 ? pop(T, 69.7 + j * 0.32, 76.2) : 0; put(o2, v, o2.position.x, o2.position.y, 0.28, 0, 0, 0.85); }); }
    /* scene 6: magnifier, nervous drops */
    { const v = pop(T, 51.92, 57.6, 0.5); W.mag.visible = v > 0.01; W.mag.scale.setScalar(max(0.001, v * 0.86));
      W.drops.forEach((o, j) => { const red = j > 1, a = red ? 63.3 : 54.4, b = red ? 65.9 : 57.4, n = j % 2, v2_ = pop(T, a + n * 0.18, b), w2 = (clock * 1.1 + n * 0.5) % 1, p = by(W.M, 0.86 + n * 0.08 + w2 * 0.1, 0.52 - n * 0.3 + w2 * 0.08); put(o, v2_ * (0.75 + 0.25 * sin(PI * w2)), p[0], p[1], p[2], camYaw, n ? -1.45 : -0.95, 0.95); }); }
    /* scene 7: gears turn while it is being adjusted */
    W.gears.forEach((o, j) => { const v = pop(T, 62.9 + j * 0.15, 66.2); put(o, v, j ? 0.32 : -0.42, lerp(2.86, lim(5.2) + 1.15, nar) + (j ? 0.12 : 0), -1.95, 0, (j ? -1.28 : 1) * (T * 1.8 + clock * 0.4), j ? 0.62 : 0.8); });
    /* scene 9: launch */
    { const R = W.rocket, t0 = 80.95, d = max(0, T - t0), y = 1.25 * d * d, rum = fade(T, 79.7, 81.6, 0.3); R.visible = T > 70 && T < 86; R.position.set(sin(T * 63) * 0.03 * rum, 0.4 + y, -3.0); R.rotation.set(0, d * 0.35, sin(T * 47) * 0.012 * rum); const fl = R.userData.flame, on = smooth(seg(T, 79.7, 80.6)); fl.visible = on > 0.01; fl.scale.set(on * (1 + 0.08 * sin(clock * 40)), on * (0.55 + 0.6 * seg(T, 80.7, 81.5)) * (1 + 0.14 * sin(clock * 33)), on);
      const sv = T > 79.6 && T < 86.5; W.smoke.show(sv); if (sv) { for (let j = 0; j < 100; j++) { let x, y2, z, s2; if (j < 40) { const b = 79.7 + (j / 40) * 2.4, a = T - b, L = seg(a, 0, 2.6), an = rnd(j) * PI * 2, r = 0.5 + ease.out(L) * (1.5 + rnd(j + 5) * 1.4); x = cos(an) * r; z = sin(an) * r * 0.55; y2 = 0.35 + rnd(j + 9) * 0.35 + L * 0.5; s2 = a < 0 ? 0 : ease.out(seg(a, 0, 0.7)) * (0.34 + rnd(j + 3) * 0.3) * (1 - smooth(seg(a, 1.7, 3.0))); } else { const h2 = ((j - 40) / 60) * 26, th = t0 + Math.sqrt(h2 / 1.25), a = T - th - 0.05; x = (rnd(j) - 0.5) * 0.5 * (1 + a); z = (rnd(j + 2) - 0.5) * 0.4; y2 = h2 + 0.1; s2 = a < 0 ? 0 : ease.out(seg(a, 0, 0.3)) * (0.36 + rnd(j + 4) * 0.26) * (1 - smooth(seg(a, 0.7, 2.0))); } setI(W.smoke, j, X(8) + x, y2, -3 + z, s2); } W.smoke.m.instanceMatrix.needsUpdate = true; } }
    /* finale */
    W.pom.forEach((o) => { const v = T > 84 ? pop(T, 85, 96.4) : 0; o.visible = v > 0.01; o.scale.setScalar(max(0.001, v * 1.02)); o.rotation.z = sin(T * 12) * 0.3; });
    { const on = smooth(seg(T, 85.2, 87)); W.conf.show(on > 0); if (on > 0) { const t = clock * 0.55 + T * 0.35; W.conf.m.count = W.confN; for (let j = 0; j < W.confN; j++) { const a = rnd(j), b = rnd(j + 1000), d = rnd(j + 2000), H = 20, y = H - ((t * (0.8 + a * 0.7) + b * H) % H), x = X(9) + (d - 0.5) * 17 + sin(t * 1.3 + j) * 0.35, z = -6 + rnd(j + 3000) * 8.2; setI(W.conf, j, x, y, z, on * (0.8 + a * 0.6), t * 3 * (a + 0.4) + j, t * 2 * b + j, j); } W.conf.m.instanceMatrix.needsUpdate = true; } }
    { let any = false; for (let f = 0; f < 5; f++) { const [t0, fx, fy, fz] = fire[f], a = T - t0, vis = a > 0 && a < 1.9; for (let j = 0; j < 30; j++) { const n = f * 30 + j; if (!vis) { setI(W.fire, n, 0, -50, 0, 0); continue; } any = true; const an = (j / 30) * PI * 2 * 1 + f, ring = j % 3 ? 1 : 0.55, r = ease.out(seg(a, 0, 1.1)) * 3 * ring; setI(W.fire, n, X(fx) + cos(an) * r, fy + sin(an) * r - a * a * 0.35, fz, (j % 3 ? 0.17 : 0.24) * (1 - ease.in(seg(a, 0.6, 1.9))), 0, 0, an + a * 2); } } W.fire.show(any); if (any) W.fire.m.instanceMatrix.needsUpdate = true; }

    W.blobs.forEach((b, j) => { const o = j ? W.M : W.C, lift = o.root.position.y - o.floor; b.visible = !W.key.castShadow; b.position.set(o.root.position.x + 0.1, o.floor + 0.02, o.root.position.z + 0.02); b.scale.set(1.75 - lift, 1, 1.15 - lift * 0.6); });
    /* anchors for the speech bubbles */
    const anc = (b) => v1.set(b.root.position.x + sin(b.root.rotation.y) * b.v.body[0], b.floor + 2.52, b.root.position.z).project(cam);
    const a1 = anc(W.C); const ac = [a1.x, a1.y]; const a2 = anc(W.M); return { c: ac, m: [a2.x, a2.y], night, nar, scene: i };
  }
  S.film = { build, frame, X };
})();
