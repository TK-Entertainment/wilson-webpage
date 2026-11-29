// @ts-nocheck
/* eslint-disable */
// 銀河鐵道 — procedural modern tram + railway of light (three.js r160, no external assets)
//
//   createTrain(THREE, { cars = 3, stripe = '#e8483f', envMap, envMapIntensity, railGlow, railGlowIntensity })
//     → { group, place(curve, u, dir = 1), setStripe(color), update(t, dt, speed), length, cars, materials, dispose() }
//   createRails(THREE, curve, { gauge = 1.4, color, width, intensity, minPx, sleeperSpacing, fadeNear, fadeFar, ... })
//     → { group, update(t), dispose() }
//   createEnvironment(THREE, renderer, { sun, warm, sky, horizon, ground, strength })
//     → PMREM texture for scene.environment (soft studio-like reflections; dispose it yourself)
//
// place(curve, u, dir): the train's FRONT sits at arc-length parameter u (getPointAt/getTangentAt); dir = 1 travels
// toward increasing u, -1 toward decreasing u. Each car body rides on two pivots (bogies) laid on the curve, so the
// cars articulate on bends; gangway bellows stretch between them. Closed curves (curve.closed / autoClose) wrap u.
// For accurate spacing on long curves raise curve.arcLengthDivisions (e.g. length / 0.5).
//
// Units are metres. Train local frame: +z = direction of travel, +y = up, rail top at y = 0.

// ───────────────────────────────── small helpers ─────────────────────────────────
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { // mulberry32
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const wrapU = (u, closed) => (closed ? ((u % 1) + 1) % 1 : clamp(u, 0, 1));
const isClosed = (curve) => !!(curve.closed || curve.autoClose);

// ───────────────────────────── body cross-section ─────────────────────────────
// Convex control polygon (CCW seen from +z) with a fillet radius per corner. profile(δ) returns the
// polygon offset inward by δ and re-filleted, always with the same number of points (fixed topology),
// so successive insets can be stitched into end caps.
function makeProfiler(poly, { maxSeg = 0.25, arcStep = Math.PI / 18 } = {}) {
  const V = poly.length;
  const dirs = [];
  for (let k = 0; k < V; k++) {
    const a = poly[k].p, b = poly[(k + 1) % V].p;
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    dirs.push([dx / l, dy / l]);
  }
  const turns = [], nArc = [];
  for (let k = 0; k < V; k++) {
    const di = dirs[(k - 1 + V) % V], dout = dirs[k];
    const t = Math.atan2(di[0] * dout[1] - di[1] * dout[0], di[0] * dout[0] + di[1] * dout[1]);
    turns.push(t);
    nArc.push(Math.max(2, Math.ceil(t / arcStep)));
  }
  function corners(delta) {
    const Vo = [];
    for (let k = 0; k < V; k++) {
      const di = dirs[(k - 1 + V) % V], dout = dirs[k];
      const n1 = [-di[1], di[0]], n2 = [-dout[1], dout[0]];
      const s = delta / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
      Vo.push([poly[k].p[0] + (n1[0] + n2[0]) * s, poly[k].p[1] + (n1[1] + n2[1]) * s]);
    }
    const lo = Vo.map((v, k) => Math.hypot(Vo[(k + 1) % V][0] - v[0], Vo[(k + 1) % V][1] - v[1]));
    const ro = [], tl = [];
    for (let k = 0; k < V; k++) {
      let r = Math.max(poly[k].r - delta, 0);
      const th = turns[k];
      let t = r * Math.tan(th / 2);
      const tmax = 0.49 * Math.min(lo[(k - 1 + V) % V], lo[k]);
      if (t > tmax) { t = tmax; r = t / Math.tan(th / 2); }
      ro.push(r); tl.push(t);
    }
    return { Vo, ro, tl, lo };
  }
  const c0 = corners(0);
  const mSeg = [];
  for (let k = 0; k < V; k++) mSeg.push(Math.max(1, Math.round((c0.lo[k] - c0.tl[k] - c0.tl[(k + 1) % V]) / maxSeg)));
  function profile(delta = 0) {
    const { Vo, ro, tl } = corners(delta);
    const P = [];
    for (let k = 0; k < V; k++) {
      const di = dirs[(k - 1 + V) % V], dout = dirs[k];
      const S = [Vo[k][0] - di[0] * tl[k], Vo[k][1] - di[1] * tl[k]];
      const C = [S[0] - di[1] * ro[k], S[1] + di[0] * ro[k]];
      const a0 = Math.atan2(S[1] - C[1], S[0] - C[0]);
      for (let i = 0; i <= nArc[k]; i++) {
        const a = a0 + (turns[k] * i) / nArc[k];
        P.push(ro[k] > 1e-6 ? [C[0] + ro[k] * Math.cos(a), C[1] + ro[k] * Math.sin(a)] : [S[0], S[1]]);
      }
      const k2 = (k + 1) % V;
      const E = [Vo[k][0] + dout[0] * tl[k], Vo[k][1] + dout[1] * tl[k]];
      const S2 = [Vo[k2][0] - dout[0] * tl[k2], Vo[k2][1] - dout[1] * tl[k2]];
      for (let i = 1; i < mSeg[k]; i++) { const t = i / mSeg[k]; P.push([E[0] + (S2[0] - E[0]) * t, E[1] + (S2[1] - E[1]) * t]); }
    }
    return P;
  }
  return profile;
}

function normals2D(P) {
  const N = P.length, out = [];
  for (let i = 0; i < N; i++) {
    let a = P[(i - 1 + N) % N], b = P[(i + 1) % N];
    let tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty);
    if (l < 1e-9) { tx = 1; ty = 0; l = 1; }
    out.push([ty / l, -tx / l]); // CCW polygon → right of travel is outward
  }
  return out;
}

// Loft a profile between two end surfaces. Each end is { base(x,y) setback ≥ 0, R(x,y) edge-rounding
// radius, Rmax, F fillet rings, K interior rings, center [x,y], uv(x,y) }.
function loft(THREE, profile, { zr, zf, front, rear, uvSide }) {
  const P0 = profile(0), N = P0.length, n2 = normals2D(P0);
  const pos = [], uv = [], idx = [];
  const endZ = (spec, sign, x, y, delta, R) => {
    const b = spec.base ? spec.base(x, y) : 0;
    const d = Math.min(delta, R);
    const round = R > 0 ? Math.sqrt(Math.max(0, R * R - (R - d) * (R - d))) : 0;
    return (sign > 0 ? zf : zr) - sign * (b + R - round);
  };
  const Rf = P0.map(([x, y]) => front.R(x, y)), Rr = P0.map(([x, y]) => rear.R(x, y));
  for (let i = 0; i < N; i++) { const [x, y] = P0[i], z = endZ(rear, -1, x, y, 0, Rr[i]); pos.push(x, y, z); uv.push(...uvSide(x, y, z)); }
  for (let i = 0; i < N; i++) { const [x, y] = P0[i], z = endZ(front, 1, x, y, 0, Rf[i]); pos.push(x, y, z); uv.push(...uvSide(x, y, z)); }
  for (let i = 0; i < N; i++) { const i1 = (i + 1) % N; idx.push(i, N + i1, N + i, i, i1, N + i1); }
  const seams = [0, N]; // vertex ranges whose normals = exact side normals
  const cap = (spec, sign, Rarr) => {
    const rings = [];
    for (let j = 0; j <= spec.F; j++) {
      const delta = spec.F === 0 ? 0 : spec.Rmax * (1 - Math.cos((Math.PI / 2) * (j / spec.F)));
      rings.push({ pts: j === 0 ? P0 : profile(delta), delta });
    }
    const last = rings[rings.length - 1].pts, C = spec.center;
    for (let k = 1; k < spec.K; k++) {
      const s = 1 - Math.pow(k / spec.K, spec.gamma ?? 1.3);
      rings.push({ pts: last.map(([x, y]) => [C[0] + (x - C[0]) * s, C[1] + (y - C[1]) * s]), delta: Infinity });
    }
    const base = pos.length / 3;
    seams.push(base);
    for (const ring of rings) ring.pts.forEach(([x, y], i) => { pos.push(x, y, endZ(spec, sign, x, y, ring.delta, Rarr[i])); uv.push(...spec.uv(x, y)); });
    const ci = pos.length / 3;
    pos.push(C[0], C[1], endZ(spec, sign, C[0], C[1], Infinity, 0)); uv.push(...spec.uv(C[0], C[1]));
    for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < N; i++) {
      const i1 = (i + 1) % N, o = base + r * N, n = base + (r + 1) * N;
      if (sign > 0) idx.push(o + i, o + i1, n + i1, o + i, n + i1, n + i); else idx.push(o + i, n + i1, o + i1, o + i, n + i, n + i1);
    }
    const o = base + (rings.length - 1) * N;
    for (let i = 0; i < N; i++) { const i1 = (i + 1) % N; if (sign > 0) idx.push(o + i, o + i1, ci); else idx.push(o + i, ci, o + i1); }
  };
  cap(front, 1, Rf);
  cap(rear, -1, Rr);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const nr = g.attributes.normal;
  for (const s of seams) for (let i = 0; i < N; i++) nr.setXYZ(s + i, n2[i][0], n2[i][1], 0);
  return g;
}

function mergeGeos(THREE, list) {
  const names = ['position', 'normal', 'uv'].filter((n) => list.every((g) => g.attributes[n]));
  const out = new THREE.BufferGeometry();
  const idx = [];
  let off = 0;
  const data = Object.fromEntries(names.map((n) => [n, []]));
  for (let g of list) {
    if (!g.index) { const a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(i); g = g.clone(); g.setIndex(a); }
    for (const n of names) data[n].push(...g.attributes[n].array);
    for (const i of g.index.array) idx.push(i + off);
    off += g.attributes.position.count;
  }
  for (const n of names) out.setAttribute(n, new THREE.Float32BufferAttribute(data[n], n === 'uv' ? 2 : 3));
  out.setIndex(idx);
  return out;
}

function rod(THREE, a, b, r, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const g = new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()));
  const m = A.add(B).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}
const box = (THREE, w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// ───────────────────────────────── dimensions ─────────────────────────────────
const W = 1.32;            // half width at belt line
const YB = 0.22, YT = 3.34; // skirt bottom, roof crown
const BELT = 1.0, WIN_TOP = 2.58;
const STRIPE = [2.70, 2.76], STRIPE_LOW = [1.0, 1.06];
const SHIELD = [1.06, 3.0];
const GAP = 0.62;          // gangway length between car bodies

const BODY_POLY = [
  { p: [1.2, YB], r: 0.1 },
  { p: [1.32, 0.8], r: 1.5 },
  { p: [1.32, 2.5], r: 2.0 },
  { p: [1.21, 3.18], r: 0.42 },
  { p: [0, YT], r: 4.0 },
  { p: [-1.21, 3.18], r: 0.42 },
  { p: [-1.32, 2.5], r: 2.0 },
  { p: [-1.32, 0.8], r: 1.5 },
  { p: [-1.2, YB], r: 0.1 },
];

// Nose shape: setback (m) behind the nose tip as a function of (x, y).
function noseSet(x, y) {
  let s = 0;
  if (y > 1.0) s += 1.05 * Math.pow((y - 1.0) / (YT - 1.0), 1.55); // raked, forward-bulging windscreen
  if (y < 0.75) { const q = (0.75 - y) / (0.75 - YB); s += 0.16 * q * q; } // tucked chin
  const ax = Math.abs(x), Rp = 0.6, x0 = W - Rp;
  s += 0.1 * (x / W) ** 2;
  if (ax > x0) { const d = Math.min(ax - x0, Rp); s += Rp - Math.sqrt(Rp * Rp - d * d); }
  return s;
}
const noseR = (x, y) => 0.05 + 0.33 * smooth(2.4, 3.2, y);

// ───────────────────────────────── texture atlas ─────────────────────────────────
// One 2048×1024 atlas, three rows (0 = cab car, 1 = middle car, 2 = single car with two cabs).
// Each row: side panel | flat end | nose. v is driven by height y, so both sides share the panel.
const AW = 2048, AH = 1024, RH = 336, ROW_TOP = [0, 344, 688];
const SIDE_X0 = 8, SIDE_W = 1600, END_X0 = 1612, END_W = 24, NOSE_X0 = 1644, NOSE_W = 396;
const pyOf = (row, y) => ROW_TOP[row] + ((YT - y) / (YT - YB)) * RH;
const toUV = (px, py) => [px / AW, 1 - py / AH];

const CAR_TYPES = {
  cab: { L: 10.4, row: 0, front: 'nose', rear: 'flat',
    band: [-4.95, 2.3], doors: [[-3.6, -2.3], [1.0, 2.3]], wins: [[-4.9, -3.7], [-2.2, -0.65], [-0.55, 0.9]],
    cabs: [{ z: 2.3, dir: 1 }], fairing: [-4.5, 2.55] },
  mid: { L: 8.0, row: 1, front: 'flat', rear: 'flat',
    band: [-3.8, 3.8], doors: [[-0.65, 0.65]], wins: [[-3.75, -2.3], [-2.2, -0.75], [0.75, 2.2], [2.3, 3.75]],
    cabs: [], fairing: [-3.3, 3.3] },
  one: { L: 12.0, row: 2, front: 'nose', rear: 'nose',
    band: [-3.25, 3.25], doors: [[-3.2, -1.9], [1.9, 3.2]], wins: [[-1.8, -0.05], [0.05, 1.8]],
    cabs: [{ z: 3.25, dir: 1 }, { z: -3.25, dir: -1 }], fairing: [-3.4, 3.4] },
};

function paintAtlas(cv, stripeCss) {
  const { albedo, emis, orm } = cv;
  const A = albedo.getContext('2d'), E = emis.getContext('2d'), O = orm.getContext('2d');
  const BODY = '#e9ecef', ROOF = '#d6dade', SKIRT = '#8e959c', GLASS = '#0b0e12', SEAM = '#6c737a';
  // ORM atlas: R = per-pane id (drives window flicker; AO is unused), G = roughness, B = metalness
  const ormCss = (rough, metal, id = 0) => `rgb(${id},${Math.round(rough * 255)},${Math.round(metal * 255)})`;
  let paneSeq = 0;
  const paneId = () => 8 + ((paneSeq++ * 97 + 31) % 240);
  A.setTransform(1, 0, 0, 1, 0, 0); E.setTransform(1, 0, 0, 1, 0, 0); O.setTransform(1, 0, 0, 1, 0, 0);
  A.fillStyle = BODY; A.fillRect(0, 0, AW, AH);
  E.fillStyle = '#000'; E.fillRect(0, 0, AW, AH);
  O.fillStyle = ormCss(0.3, 0.14); O.fillRect(0, 0, AW, AH);
  const sc = hexToRgb(stripeCss);
  const stripeGlow = `rgb(${Math.round(sc[0] * 0.34)},${Math.round(sc[1] * 0.34)},${Math.round(sc[2] * 0.34)})`;

  // all three contexts get the same metre-space transform; fn(ctx, which) draws
  const each = (setT, fn) => { for (const [ctx, which] of [[A, 'a'], [E, 'e'], [O, 'o']]) { ctx.save(); setT(ctx); fn(ctx, which); ctx.restore(); } };
  const rr = (ctx, x0, y0, x1, y1, r) => { ctx.beginPath(); ctx.roundRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0), r); };

  for (const key of Object.keys(CAR_TYPES)) {
    const T = CAR_TYPES[key], L = T.L, row = T.row;
    const k = RH / (YT - YB);
    const sideT = (ctx) => { const a = SIDE_W / L; ctx.setTransform(a, 0, 0, -k, SIDE_X0 + (L / 2) * a, ROW_TOP[row] + YT * k); };
    const rnd = rng(1234 + row * 77);
    // ── side panel ──
    each(sideT, (ctx, w) => {
      const X0 = -L / 2 - 0.2, X1 = L / 2 + 0.2;
      // roof & skirt
      ctx.fillStyle = w === 'a' ? ROOF : w === 'e' ? '#000' : ormCss(0.45, 0.25); ctx.fillRect(X0, 3.14, X1 - X0, 0.4);
      ctx.fillStyle = w === 'a' ? SKIRT : w === 'e' ? '#000' : ormCss(0.55, 0.15); ctx.fillRect(X0, YB - 0.2, X1 - X0, 0.42 - YB + 0.2);
      if (w === 'a') { ctx.fillStyle = '#5e656c'; ctx.fillRect(X0, 0.415, X1 - X0, 0.014); }
      // window band
      if (w !== 'e') { ctx.fillStyle = w === 'a' ? GLASS : ormCss(0.11, 0.0); rr(ctx, T.band[0], BELT, T.band[1], WIN_TOP, 0.1); ctx.fill(); }
      // cab side windows (run out to the car end; geometry trims them along the nose)
      for (const c of T.cabs) {
        const z0 = c.z + 0.65 * c.dir, zEnd = c.dir * (L / 2 + 0.2);
        if (w !== 'e') { ctx.fillStyle = w === 'a' ? GLASS : ormCss(0.11, 0); rr(ctx, z0, SHIELD[0], zEnd, SHIELD[1], 0.12); ctx.fill(); }
        else {
          const g = ctx.createLinearGradient(0, SHIELD[0], 0, SHIELD[1]);
          g.addColorStop(0, 'rgba(90,52,22,1)'); g.addColorStop(0.35, 'rgba(40,24,12,1)'); g.addColorStop(1, 'rgba(14,10,8,1)');
          ctx.fillStyle = g; rr(ctx, z0, SHIELD[0], zEnd, SHIELD[1], 0.12); ctx.fill();
        }
      }
      // window panes: subtle frames in the glass + lit interiors
      for (const [z0, z1] of T.wins) {
        if (w === 'a') { ctx.strokeStyle = '#1d232a'; ctx.lineWidth = 0.022; rr(ctx, z0, BELT + 0.05, z1, WIN_TOP - 0.05, 0.08); ctx.stroke(); }
        if (w === 'e') paintInterior(ctx, z0 + 0.02, z1 - 0.02, BELT + 0.07, WIN_TOP - 0.07, 0.8 + 0.25 * rnd(), rnd, false);
        if (w === 'o') { ctx.fillStyle = ormCss(0.11, 0, paneId()); rr(ctx, z0 + 0.03, BELT + 0.08, z1 - 0.03, WIN_TOP - 0.08, 0.06); ctx.fill(); }
      }
      // doors
      for (const [z0, z1] of T.doors) {
        const zm = (z0 + z1) / 2;
        if (w === 'a') {
          ctx.fillStyle = BODY; rr(ctx, z0, 0.3, z1, BELT + 0.02, 0.06); ctx.fill();
          ctx.strokeStyle = SEAM; ctx.lineWidth = 0.014; rr(ctx, z0, 0.3, z1, 2.62, 0.08); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(zm, 0.3); ctx.lineTo(zm, 2.62); ctx.stroke();
          ctx.fillStyle = GLASS; rr(ctx, z0 + 0.09, 1.12, zm - 0.04, 2.5, 0.07); ctx.fill(); rr(ctx, zm + 0.04, 1.12, z1 - 0.09, 2.5, 0.07); ctx.fill();
          ctx.fillStyle = '#c9a25a'; ctx.fillRect(zm - 0.11, 2.555, 0.22, 0.02); // door indicator
        }
        if (w === 'o') { ctx.fillStyle = ormCss(0.3, 0.14); rr(ctx, z0, 0.3, z1, BELT + 0.02, 0.06); ctx.fill(); ctx.fillStyle = ormCss(0.11, 0, paneId()); rr(ctx, z0 + 0.09, 1.12, z1 - 0.09, 2.5, 0.07); ctx.fill(); }
        if (w === 'e') {
          paintInterior(ctx, z0 + 0.1, zm - 0.05, 1.13, 2.49, 0.95 + 0.1 * rnd(), rnd, true);
          paintInterior(ctx, zm + 0.05, z1 - 0.1, 1.13, 2.49, 0.95 + 0.1 * rnd(), rnd, true);
          ctx.fillStyle = 'rgb(255,170,70)'; ctx.fillRect(zm - 0.11, 2.555, 0.22, 0.02);
        }
      }
      // stripe — runs above the windows, sweeps down behind each cab and runs under the windscreen
      if (w !== 'o') {
        ctx.fillStyle = w === 'a' ? stripeCss : stripeGlow; ctx.strokeStyle = ctx.fillStyle;
        const zl = T.cabs.find((c) => c.dir < 0)?.z ?? -L / 2 - 0.2, zh = T.cabs.find((c) => c.dir > 0)?.z ?? L / 2 + 0.2;
        ctx.fillRect(zl - 0.005, STRIPE[0], zh - zl + 0.01, STRIPE[1] - STRIPE[0]);
        ctx.lineWidth = STRIPE[1] - STRIPE[0]; ctx.lineCap = 'butt';
        for (const c of T.cabs) {
          const s = c.dir, ym = (STRIPE[0] + STRIPE[1]) / 2, yl = (STRIPE_LOW[0] + STRIPE_LOW[1]) / 2;
          ctx.beginPath(); ctx.moveTo(c.z - 0.01 * s, ym);
          ctx.bezierCurveTo(c.z + 0.36 * s, ym, c.z + 0.26 * s, yl, c.z + 0.66 * s, yl); ctx.stroke();
          ctx.fillRect(Math.min(c.z + 0.65 * s, s * (L / 2 + 0.2)), STRIPE_LOW[0], Math.abs(s * (L / 2 + 0.2) - (c.z + 0.65 * s)), STRIPE_LOW[1] - STRIPE_LOW[0]);
        }
      }
    });
    // ── flat end (mostly hidden by the gangway) ──
    const endT = (ctx) => { const a = END_W / (2 * W); ctx.setTransform(a, 0, 0, -k, END_X0 + W * a, ROW_TOP[row] + YT * k); };
    each(endT, (ctx, w) => {
      if (w === 'a') { ctx.fillStyle = SKIRT; ctx.fillRect(-W - 0.1, YB - 0.2, 2 * W + 0.2, 0.42 - YB + 0.2); ctx.fillStyle = '#2a2e33'; ctx.fillRect(-0.95, 0.45, 1.9, 2.5); ctx.fillStyle = stripeCss; ctx.fillRect(-W - 0.1, STRIPE[0], 2 * W + 0.2, STRIPE[1] - STRIPE[0]); }
      if (w === 'o') { ctx.fillStyle = ormCss(0.7, 0.1); ctx.fillRect(-0.95, 0.45, 1.9, 2.5); }
    });
    // ── nose ──
    const noseT = (ctx) => { const a = NOSE_W / (2 * W); ctx.setTransform(a, 0, 0, -k, NOSE_X0 + W * a, ROW_TOP[row] + YT * k); };
    each(noseT, (ctx, w) => {
      const X0 = -W - 0.3, X1 = W + 0.3;
      ctx.fillStyle = w === 'a' ? SKIRT : w === 'e' ? '#000' : ormCss(0.55, 0.15); ctx.fillRect(X0, YB - 0.2, X1 - X0, 0.42 - YB + 0.2);
      if (w === 'a') { ctx.fillStyle = '#5e656c'; ctx.fillRect(X0, 0.415, X1 - X0, 0.014); }
      ctx.fillStyle = w === 'a' ? ROOF : w === 'e' ? '#000' : ormCss(0.45, 0.25); ctx.fillRect(X0, 3.16, X1 - X0, 0.4);
      // windscreen
      if (w === 'a') { ctx.fillStyle = GLASS; ctx.fillRect(X0, SHIELD[0], X1 - X0, SHIELD[1] - SHIELD[0]); }
      if (w === 'o') { ctx.fillStyle = ormCss(0.11, 0); ctx.fillRect(X0, SHIELD[0], X1 - X0, SHIELD[1] - SHIELD[0]); }
      if (w === 'e') {
        const g = ctx.createLinearGradient(0, SHIELD[0], 0, SHIELD[1]);
        g.addColorStop(0, 'rgb(80,46,20)'); g.addColorStop(0.3, 'rgb(34,20,10)'); g.addColorStop(1, 'rgb(10,8,7)');
        ctx.fillStyle = g; ctx.fillRect(X0, SHIELD[0], X1 - X0, SHIELD[1] - SHIELD[0]);
      }
      // destination display box
      if (w === 'a') { ctx.fillStyle = '#030405'; rr(ctx, -0.74, 2.66, 0.74, 2.93, 0.03); ctx.fill(); }
      // headlight visor: one dark glossy band across the face
      if (w !== 'e') { ctx.fillStyle = w === 'a' ? '#15181c' : ormCss(0.08, 0.2); rr(ctx, -1.16, 0.75, 1.16, 0.97, 0.11); ctx.fill(); }
      if (w === 'a') { ctx.fillStyle = '#4d545b'; ctx.fillRect(-0.32, 0.52, 0.64, 0.012); }
      // through the cab door you can just see the lit saloon
      if (w === 'e') {
        ctx.save(); ctx.filter = 'blur(1px)';
        const g2 = ctx.createLinearGradient(0, 1.62, 0, 2.36);
        g2.addColorStop(0, 'rgb(22,12,6)'); g2.addColorStop(0.7, 'rgb(46,27,13)'); g2.addColorStop(1, 'rgb(66,42,22)');
        ctx.fillStyle = g2; rr(ctx, -0.24, 1.62, 0.24, 2.36, 0.04); ctx.fill();
        ctx.fillStyle = 'rgb(84,58,34)'; ctx.fillRect(-0.24, 2.3, 0.48, 0.025);
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-0.012, 1.62, 0.024, 0.74);
        ctx.restore();
      }
      // stripe under the windscreen
      if (w !== 'o') { ctx.fillStyle = w === 'a' ? stripeCss : stripeGlow; ctx.fillRect(X0, STRIPE_LOW[0], X1 - X0, STRIPE_LOW[1] - STRIPE_LOW[0]); }
    });
    // destination sign (dot-matrix), drawn in pixel space
    paintSign(E, NOSE_X0 + ((W - 0.7) / (2 * W)) * NOSE_W, pyOf(row, 2.9), (1.4 / (2 * W)) * NOSE_W, pyOf(row, 2.69) - pyOf(row, 2.9));
  }
}

function hexToRgb(css) {
  const c = document.createElement('canvas').getContext('2d');
  c.fillStyle = css; const s = c.fillStyle; // normalised #rrggbb
  if (s[0] === '#') return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  const m = s.match(/\d+(\.\d+)?/g) || [232, 72, 63]; return m.slice(0, 3).map(Number);
}

function paintInterior(ctx, z0, z1, y0, y1, bright, rnd, isDoor) {
  const h = y1 - y0, b = bright;
  const col = (r, g, bl, k) => `rgb(${Math.round(r * k * b)},${Math.round(g * k * b)},${Math.round(bl * k * b)})`;
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  g.addColorStop(0, col(150, 74, 30, 0.42));
  g.addColorStop(0.45, col(214, 128, 62, 0.62));
  g.addColorStop(0.82, col(255, 186, 112, 0.86));
  g.addColorStop(1, col(255, 214, 158, 1));
  ctx.save();
  ctx.beginPath(); ctx.roundRect(Math.min(z0, z1), y0, Math.abs(z1 - z0), h, 0.06); ctx.clip();
  ctx.fillStyle = g; ctx.fillRect(z0, y0, z1 - z0, h);
  // ceiling light line
  ctx.fillStyle = col(255, 236, 205, 1.25); ctx.fillRect(z0, y1 - 0.07, z1 - z0, 0.03);
  // handrail
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(z0, y1 - 0.3, z1 - z0, 0.018);
  if (!isDoor) {
    // seat backs
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    for (let z = z0 + 0.15 + rnd() * 0.3; z < z1 - 0.35; z += 0.82) { ctx.beginPath(); ctx.roundRect(z, y0 - 0.05, 0.46, 0.36, 0.08); ctx.fill(); }
  }
  // poles
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  const nP = isDoor ? 1 : 1 + Math.floor(rnd() * 2);
  for (let i = 0; i < nP; i++) ctx.fillRect(z0 + (z1 - z0) * (0.2 + 0.6 * rnd()), y0, 0.028, h);
  ctx.restore();
}

function paintSign(E, x, y, w, h) {
  const text = '銀河鐵道';
  const lw = Math.max(8, Math.round(w / 2)), lh = Math.max(6, Math.round(h / 2));
  const c = document.createElement('canvas'); c.width = lw; c.height = lh;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, lw, lh);
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'center';
  g.font = `600 ${Math.round(lh * 0.86)}px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif`;
  g.fillText(text, lw / 2, lh / 2 + 0.5);
  const d = g.getImageData(0, 0, lw, lh).data;
  E.save(); E.setTransform(1, 0, 0, 1, 0, 0);
  E.fillStyle = 'rgb(46,22,6)'; E.fillRect(x, y, w, h);
  const sx = w / lw, sy = h / lh;
  for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) {
    const v = d[(j * lw + i) * 4] / 255;
    if (v < 0.35) continue;
    E.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(156 * v)},${Math.round(52 * v)})`;
    E.fillRect(x + i * sx + 0.15 * sx, y + j * sy + 0.15 * sy, sx * 0.75, sy * 0.75);
  }
  E.restore();
}

// ───────────────────────────────── environment ─────────────────────────────────
export function createEnvironment(THREE, renderer, {
  sun = [-0.82, 0.1, -0.56], warm = '#ffb070', sky = '#0d1730', horizon = '#2c3650', ground = '#0a0b10', strength = 1,
} = {}) {
  const scene = new THREE.Scene();
  const S = new THREE.Vector3(...sun).normalize();
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uSun: { value: S }, uWarm: { value: new THREE.Color(warm) }, uSky: { value: new THREE.Color(sky) }, uHor: { value: new THREE.Color(horizon) }, uGround: { value: new THREE.Color(ground) }, uK: { value: strength } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 uSun,uWarm,uSky,uHor,uGround; uniform float uK; varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float e = d.y;
        vec3 c = mix(uHor, uSky, smoothstep(0.0, 0.7, e));
        c = mix(c, uGround, smoothstep(0.0, -0.35, e));
        float cs = max(dot(d, uSun), 0.0);
        vec2 hs = normalize(uSun.xz); vec2 hd = normalize(d.xz + 1e-5);
        float az = max(dot(hs, hd), 0.0);
        float hz = exp(-abs(e) * 9.0);
        c += vec3(0.95, 0.86, 0.78) * hz * 0.32;                       // pale haze line all around
        c += uWarm * smoothstep(0.02, -0.4, e) * (0.10 + 0.25 * az);    // golden haze below
        c += uWarm * (pow(az, 3.0) * hz * 1.2 + pow(cs, 24.0) * 1.6 + pow(cs, 400.0) * 7.0);
        gl_FragColor = vec4(c * uK, 1.0); }`,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 64, 32), mat));
  // softboxes → long clean highlights on the body
  const strip = (w, h, pos, look, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k * strength), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); scene.add(m);
  };
  strip(60, 3.5, [0, 30, 0], [0, 0, 0], '#eef2ff', 1.1);                         // overhead line → roof/shoulder highlight
  strip(70, 5, [S.x * 40, 4, S.z * 40], [0, 2, 0], warm, 2.2);                     // warm low key
  strip(50, 2.2, [-S.x * 40, 9, -S.z * 40], [0, 2, 0], '#c8d4ff', 0.35);            // cool counter rim
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.03);
  pmrem.dispose();
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt.texture;
}

// ───────────────────────────────── the train ─────────────────────────────────
export function createTrain(THREE, { cars = 3, stripe = '#e8483f', envMap = null, envMapIntensity = 1, railGlow = '#ffc890', railGlowIntensity = 0.3 } = {}) {
  cars = Math.max(1, Math.round(cars));
  const group = new THREE.Group();
  group.name = 'galactic-tram';

  // ── textures ──
  const mk = () => { const c = document.createElement('canvas'); c.width = AW; c.height = AH; return c; };
  const cv = { albedo: mk(), emis: mk(), orm: mk() };
  paintAtlas(cv, stripe);
  // roughness/metalness needs far less resolution: keep a half-size copy only
  const ormSmall = document.createElement('canvas'); ormSmall.width = AW / 2; ormSmall.height = AH / 2;
  ormSmall.getContext('2d').drawImage(cv.orm, 0, 0, AW / 2, AH / 2);
  cv.orm.width = cv.orm.height = 1;
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const albedoTex = tex(cv.albedo, true), emisTex = tex(cv.emis, true), ormTex = tex(ormSmall, false);

  const uTime = { value: 0 };
  const uRailGlow = { value: new THREE.Color(railGlow).multiplyScalar(railGlowIntensity) };
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, map: albedoTex,
    emissive: 0xffffff, emissiveMap: emisTex, emissiveIntensity: 2.3,
    roughness: 1, metalness: 1, roughnessMap: ormTex, metalnessMap: ormTex,
    clearcoat: 0.8, clearcoatRoughness: 0.11,
    envMapIntensity,
  });
  if (envMap) bodyMat.envMap = envMap;
  bodyMat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.uniforms.uRailGlow = uRailGlow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform vec3 uRailGlow;\nvarying float vLY;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      #ifdef USE_EMISSIVEMAP
      { float id = floor(texture2D(roughnessMap, vRoughnessMapUv).r * 255.0 + 0.5);
        float h = fract(sin(id * 12.9898) * 43758.5453);
        float f = 0.94 + 0.06 * sin(uTime * (0.5 + 1.3 * h) + h * 40.0);
        float blink = step(0.992, fract(sin(floor(uTime * 9.0 + h * 50.0) * 7.13 + id) * 4375.85)) * step(0.82, h);
        totalEmissiveRadiance *= f * (1.0 - 0.45 * blink); }
      #endif
      { // warm uplight from the rails of light beneath the car
        vec3 wN = inverseTransformDirection(normal, viewMatrix);
        float under = smoothstep(1.25, 0.25, vLY) * (0.3 + 0.7 * clamp(0.5 - 0.5 * wN.y, 0.0, 1.0));
        totalEmissiveRadiance += uRailGlow * under * diffuseColor.rgb; }`)
      // sun glints on glossy glass would bloom into fake lamps: keep direct highlights just under the bloom threshold
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.5));
      #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect = min(clearcoatSpecularDirect, vec3(0.5));
      #endif`);
  };
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x17191d, roughness: 0.5, metalness: 0.65, envMapIntensity });
  if (envMap) darkMat.envMap = envMap;
  const headMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#eaf1ff').multiplyScalar(9), side: THREE.DoubleSide });
  const tailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff2a18').multiplyScalar(7), side: THREE.DoubleSide });

  // ── geometry (built once per car type) ──
  const bodyProfile = makeProfiler(BODY_POLY, { maxSeg: 0.26 });
  const fairProfile = makeProfiler([
    { p: [0.95, 3.16], r: 0.04 }, { p: [0.85, 3.52], r: 0.16 }, { p: [-0.85, 3.52], r: 0.16 }, { p: [-0.95, 3.16], r: 0.04 },
  ], { maxSeg: 0.3 });
  const endSpec = (kind, row) => kind === 'nose'
    ? { base: noseSet, R: noseR, Rmax: 0.38, F: 6, K: 9, center: [0, 1.8], gamma: 1.25, uv: (x, y) => toUV(NOSE_X0 + ((x + W) / (2 * W)) * NOSE_W, pyOf(row, y)) }
    : { base: null, R: () => 0.1, Rmax: 0.1, F: 3, K: 1, center: [0, 1.8], uv: (x, y) => toUV(END_X0 + ((x + W) / (2 * W)) * END_W, pyOf(row, y)) };

  const geoCache = {};
  function carGeos(key) {
    if (geoCache[key]) return geoCache[key];
    const T = CAR_TYPES[key], L = T.L, row = T.row;
    const body = loft(THREE, bodyProfile, {
      zr: -L / 2, zf: L / 2, front: endSpec(T.front, row), rear: endSpec(T.rear, row),
      uvSide: (x, y, z) => toUV(SIDE_X0 + ((z + L / 2) / L) * SIDE_W, pyOf(row, y)),
    });
    const roofUV = () => toUV(SIDE_X0 + SIDE_W * 0.5, pyOf(row, 3.3));
    const fairEnd = { base: (x, y) => 0.45 * Math.pow(Math.max(0, (y - 3.16) / 0.36), 1.4), R: () => 0.1, Rmax: 0.12, F: 3, K: 3, center: [0, 3.36], uv: roofUV };
    const fairing = loft(THREE, fairProfile, { zr: T.fairing[0], zf: T.fairing[1], front: fairEnd, rear: fairEnd, uvSide: roofUV });
    const bodyGeo = mergeGeos(THREE, [body, fairing]);
    // running gear (dark)
    const dark = [];
    const piv = L / 2 - 1.8;
    dark.push(box(THREE, 2.0, 0.12, L - 2.2, 0, 0.17, 0));
    for (const zp of [-piv, piv]) {
      for (const sx of [-1, 1]) dark.push(box(THREE, 0.14, 0.14, 2.3, sx * 0.9, 0.24, zp));
      for (const dz of [-0.9, 0.9]) for (const sx of [-1, 1]) {
        dark.push(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 18, 1).rotateZ(Math.PI / 2).translate(sx * 0.72, 0.3, zp + dz));
      }
    }
    for (const g of dark) if (g.index === null) g.setIndex([...Array(g.attributes.position.count).keys()]);
    const darkGeo = mergeGeos(THREE, dark);
    // lamps
    const lamp = (sign) => {
      const pts = [], seg = 10, hl = 0.2, r = 0.042;
      for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + (Math.PI * i) / seg; pts.push([hl + r * Math.cos(a), r * Math.sin(a)]); }
      for (let i = 0; i <= seg; i++) { const a = Math.PI / 2 + (Math.PI * i) / seg; pts.push([-hl + r * Math.cos(a), r * Math.sin(a)]); }
      const geos = [];
      for (const sx of [-1, 1]) {
        const cx = sx * 0.8, cy = 0.86, pos = [], idx = [];
        const zAt = (x, y) => sign * (L / 2 - noseSet(x, y) + 0.022);
        pos.push(cx, cy, zAt(cx, cy));
        pts.forEach(([x, y]) => pos.push(cx + x, cy + y, zAt(cx + x, cy + y)));
        for (let i = 1; i <= pts.length; i++) idx.push(0, i, (i % pts.length) + 1);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
        geos.push(g);
      }
      return mergeGeos(THREE, geos);
    };
    const front = T.front === 'nose' ? lamp(1) : null;
    const rear = T.rear === 'nose' ? lamp(-1) : null;
    return (geoCache[key] = { bodyGeo, darkGeo, front, rear, L, piv });
  }

  function pantographGeo(yBase) {
    const y = yBase, g = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.push(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 8).translate(sx * 0.42, y + 0.06, sz * 0.55));
    for (const sx of [-1, 1]) g.push(box(THREE, 0.06, 0.05, 1.3, sx * 0.42, y + 0.145, 0));
    g.push(box(THREE, 0.9, 0.05, 0.08, 0, y + 0.145, -0.55));
    for (const sx of [-1, 1]) g.push(rod(THREE, [sx * 0.28, y + 0.17, -0.5], [sx * 0.05, y + 0.62, 0.62], 0.032));
    g.push(rod(THREE, [0, y + 0.62, 0.62], [0, y + 0.98, -0.34], 0.024));
    g.push(rod(THREE, [0.12, y + 0.17, -0.25], [0.05, y + 0.44, 0.33], 0.016));
    for (const dz of [-0.4, -0.26]) {
      g.push(rod(THREE, [-0.72, y + 1.0, dz], [0.72, y + 1.0, dz], 0.026));
      for (const sx of [-1, 1]) g.push(rod(THREE, [sx * 0.72, y + 1.0, dz], [sx * 0.93, y + 0.9, dz], 0.022));
    }
    g.push(rod(THREE, [-0.3, y + 0.98, -0.33], [0.3, y + 0.98, -0.33], 0.02));
    return mergeGeos(THREE, g.map((q) => (q.index ? q : q.setIndex([...Array(q.attributes.position.count).keys()]))));
  }

  // ── assemble cars ──
  const types = cars === 1 ? ['one'] : ['cab', ...Array(cars - 2).fill('mid'), 'cab'];
  const panIdx = Math.floor(cars / 2);
  const carList = [];
  let off = 0;
  types.forEach((key, i) => {
    const G = carGeos(key);
    const flip = cars > 1 && i === cars - 1; // trailing cab faces backwards
    const node = new THREE.Object3D();
    const inner = new THREE.Object3D();
    if (flip) inner.rotation.y = Math.PI;
    node.add(inner);
    const body = new THREE.Mesh(G.bodyGeo, bodyMat);
    const darkParts = [G.darkGeo];
    if (i === panIdx) darkParts.push(pantographGeo(3.52));
    const dark = new THREE.Mesh(darkParts.length > 1 ? mergeGeos(THREE, darkParts) : G.darkGeo, darkMat);
    inner.add(body, dark);
    // lamps: white LED headlights on the leading cab, red tail lights on the trailing one
    if (i === 0 && G.front) inner.add(new THREE.Mesh(G.front, headMat));
    if (flip && G.front) inner.add(new THREE.Mesh(G.front, tailMat));
    if (cars === 1 && G.rear) inner.add(new THREE.Mesh(G.rear, tailMat));
    group.add(node);
    carList.push({ node, inner, L: G.L, piv: G.piv, center: off + G.L / 2 });
    off += G.L + GAP;
  });
  const length = off - GAP;

  // gangway bellows (unit length along z, scaled at runtime)
  const bellowsGeo = (() => {
    const prof = makeProfiler([
      { p: [1.08, 0.42], r: 0.12 }, { p: [1.08, 2.98], r: 0.34 }, { p: [-1.08, 2.98], r: 0.34 }, { p: [-1.08, 0.42], r: 0.12 },
    ], { maxSeg: 0.3 });
    const P0 = prof(0), P1 = prof(0.045), N = P0.length, pos = [], idx = [];
    const rings = 11;
    for (let r = 0; r < rings; r++) { const P = r % 2 ? P1 : P0, z = -0.5 + r / (rings - 1); P.forEach(([x, y]) => pos.push(x, y, z)); }
    for (let r = 0; r < rings - 1; r++) for (let i = 0; i < N; i++) { const i1 = (i + 1) % N, a = r * N; idx.push(a + i, a + N + i1, a + N + i, a + i, a + i1, a + N + i1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  })();
  const gangways = [];
  for (let i = 0; i < carList.length - 1; i++) { const m = new THREE.Mesh(bellowsGeo, darkMat); group.add(m); gangways.push(m); }

  // ── placement ──
  const V3 = () => new THREE.Vector3();
  const v = { pF: V3(), pR: V3(), f: V3(), x: V3(), y: V3(), a: V3(), b: V3(), c: V3(), u: V3(), w: V3(), m: new THREE.Matrix4() };
  const UP = new THREE.Vector3(0, 1, 0);
  function orient(obj, pos, fwd, upHint) {
    v.x.crossVectors(upHint, fwd).normalize();
    v.y.crossVectors(fwd, v.x).normalize();
    v.m.makeBasis(v.x, v.y, fwd);
    obj.quaternion.setFromRotationMatrix(v.m);
    obj.position.copy(pos);
  }
  function place(curve, u, dir = 1) {
    const Lc = curve.getLength(), closed = isClosed(curve), d = dir >= 0 ? 1 : -1; // getLength() is cached by three
    for (const c of carList) {
      curve.getPointAt(wrapU(u - (d * (c.center - c.piv)) / Lc, closed), v.pF);
      curve.getPointAt(wrapU(u - (d * (c.center + c.piv)) / Lc, closed), v.pR);
      v.f.subVectors(v.pF, v.pR);
      if (v.f.lengthSq() < 1e-10) curve.getTangentAt(wrapU(u, closed), v.f).multiplyScalar(d);
      v.f.normalize();
      v.a.addVectors(v.pF, v.pR).multiplyScalar(0.5);
      orient(c.node, v.a, v.f, UP);
    }
    for (let i = 0; i < gangways.length; i++) {
      const A = carList[i].node, B = carList[i + 1].node;
      A.updateMatrix(); B.updateMatrix();
      v.a.set(0, 0, -carList[i].L / 2).applyMatrix4(A.matrix);
      v.b.set(0, 0, carList[i + 1].L / 2).applyMatrix4(B.matrix);
      const len = v.a.distanceTo(v.b);
      v.f.subVectors(v.a, v.b).normalize();
      v.u.set(0, 1, 0).applyQuaternion(A.quaternion).add(v.w.set(0, 1, 0).applyQuaternion(B.quaternion)).normalize();
      v.c.addVectors(v.a, v.b).multiplyScalar(0.5);
      orient(gangways[i], v.c, v.f, v.u);
      gangways[i].scale.set(1, 1, len + 0.36); // overlaps into both bodies so curves never open a gap
    }
  }

  function setStripe(color) {
    cv.orm.width = AW; cv.orm.height = AH; // paintAtlas expects full-size canvases
    paintAtlas(cv, color);
    cv.orm.width = cv.orm.height = 1;
    albedoTex.needsUpdate = true; emisTex.needsUpdate = true;
  }

  function update(t = 0, dt = 0, speed = 0) {
    uTime.value = t;
    // a whisper of suspension sway, more when moving
    const k = Math.min(1, Math.abs(speed) / 12);
    carList.forEach((c, i) => {
      c.inner.rotation.z = (0.0016 + 0.0028 * k) * Math.sin(t * 1.7 + i * 1.9) + 0.0012 * k * Math.sin(t * 4.3 + i);
      c.inner.position.y = 0.006 * k * Math.sin(t * 3.1 + i * 2.3);
    });
    void dt;
  }

  function dispose() {
    for (const g of Object.values(geoCache)) { g.bodyGeo.dispose(); g.darkGeo.dispose(); g.front?.dispose(); g.rear?.dispose(); }
    bellowsGeo.dispose();
    [albedoTex, emisTex, ormTex].forEach((t) => t.dispose());
    [bodyMat, darkMat, headMat, tailMat].forEach((m) => m.dispose());
  }

  return { group, place, setStripe, update, length, cars: carList, materials: { bodyMat, darkMat, headMat, tailMat }, dispose };
}

// ───────────────────────────────── the railway of light ─────────────────────────────────
export function createRails(THREE, curve, {
  gauge = 1.4, color = '#ffd2a0', width = 0.05, step = 0.8, intensity = 1.4, minPx = 1.2, glow = 3.2,
  sleeperSpacing = 1.25, sleeperIntensity = 0.16, fadeNear = 250, fadeFar = 1500,
} = {}) {
  const group = new THREE.Group();
  group.name = 'light-rails';
  const L = curve.getLength(), closed = isClosed(curve);
  const n = Math.max(16, Math.ceil(L / step));
  const UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
  const pos = [], tan = [], side = [], arc = [], idx = [];
  for (let r = 0; r < 2; r++) {
    const sgn = r ? 1 : -1, base = (pos.length / 3);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      curve.getPointAt(u, P); curve.getTangentAt(u, T);
      X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X);
      const px = P.x + X.x * sgn * gauge / 2 - Y.x * 0.02, py = P.y + X.y * sgn * gauge / 2 - Y.y * 0.02, pz = P.z + X.z * sgn * gauge / 2 - Y.z * 0.02;
      for (const s of [-1, 1]) { pos.push(px, py, pz); tan.push(T.x, T.y, T.z); side.push(s); arc.push(u * L); }
    }
    for (let i = 0; i < n; i++) { const a = base + i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aTangent', new THREE.Float32BufferAttribute(tan, 3));
  g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1));
  g.setAttribute('aS', new THREE.Float32BufferAttribute(arc, 1));
  g.setIndex(idx);
  const shared = { uPx: { value: 0.001 }, uTime: { value: 0 }, uNear: { value: fadeNear }, uFar: { value: fadeFar }, uColor: { value: new THREE.Color(color) } };
  const railMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uWidth: { value: width }, uMinPx: { value: minPx }, uGlow: { value: glow }, uK: { value: intensity }, uLen: { value: L }, uClosed: { value: closed ? 1 : 0 } },
    vertexShader: `attribute vec3 aTangent; attribute float aSide; attribute float aS;
      uniform float uWidth, uPx, uMinPx, uGlow;
      varying float vAcross, vThin, vS, vDist;
      void main(){
        vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
        vec3 Tn = normalize(mat3(modelMatrix) * aTangent);
        vec3 toCam = cameraPosition - wp; float dist = length(toCam);
        vec3 S = cross(Tn, toCam / dist); float sl = length(S);
        S = sl > 1e-4 ? S / sl : vec3(0.0, 1.0, 0.0);
        float pxW = dist * uPx;
        float core = max(uWidth, pxW * uMinPx);
        vThin = clamp(uWidth / (pxW * uMinPx), 0.0, 1.0);
        vAcross = aSide * uGlow; vS = aS; vDist = dist;
        wp += S * aSide * core * 0.5 * uGlow;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uTime, uNear, uFar, uK, uLen, uClosed;
      varying float vAcross, vThin, vS, vDist;
      void main(){
        float a = abs(vAcross);
        float core = 1.0 - smoothstep(0.6, 1.15, a);
        float halo = exp(-a * a * 0.8);
        float k = mix(0.42, 1.0, vThin);
        float d = 1.0 - smoothstep(uNear, uFar, vDist);
        float flow = 0.9 + 0.1 * sin(vS * 0.045 - uTime * 1.1);
        float ends = uClosed > 0.5 ? 1.0 : smoothstep(0.0, 40.0, vS) * smoothstep(uLen, uLen - 40.0, vS);
        vec3 col = uColor * (core * 1.0 + halo * 0.22) * k * d * flow * ends * uK;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const rails = new THREE.Mesh(g, railMat);
  rails.frustumCulled = false;
  const v2 = new THREE.Vector2();
  rails.onBeforeRender = (renderer, scene, camera) => {
    const rt = renderer.getRenderTarget();
    const h = rt ? rt.height : renderer.getDrawingBufferSize(v2).y;
    shared.uPx.value = camera.isPerspectiveCamera ? 2 / (camera.projectionMatrix.elements[5] * h) : 0.001;
  };
  group.add(rails);

  // sleepers: faint instanced bars, faded out where they would alias
  const count = Math.floor(L / sleeperSpacing);
  const sg = new THREE.PlaneGeometry(gauge + 0.55, 0.11).rotateX(-Math.PI / 2);
  const sleeperMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...shared, uK: { value: sleeperIntensity }, uSpacing: { value: sleeperSpacing }, uHalf: { value: (gauge + 0.55) / 2 } },
    vertexShader: `uniform float uPx, uSpacing; varying float vA, vX, vDist;
      void main(){
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec3 Tn = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0));
        vec3 toCam = cameraPosition - wp.xyz; float dist = length(toCam);
        float fore = length(cross(Tn, toCam / dist));
        float spacingPx = uSpacing * fore / (dist * uPx);
        vA = smoothstep(4.0, 12.0, spacingPx) * smoothstep(0.9, 2.2, 0.11 * fore / (dist * uPx));
        vX = position.x; vDist = dist;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `uniform vec3 uColor; uniform float uK, uNear, uFar, uHalf; varying float vA, vX, vDist;
      void main(){
        float ax = abs(vX) / uHalf;
        float prof = (0.6 + 0.4 * smoothstep(0.1, 0.5, ax)) * (1.0 - smoothstep(0.52, 0.64, ax));
        float d = 1.0 - smoothstep(uNear * 0.4, uFar * 0.6, vDist);
        gl_FragColor = vec4(uColor * uK * prof * vA * d, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sleepers = new THREE.InstancedMesh(sg, sleeperMat, count);
  const m = new THREE.Matrix4();
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    curve.getPointAt(u, P); curve.getTangentAt(u, T);
    X.crossVectors(UP, T).normalize(); Y.crossVectors(T, X);
    m.makeBasis(X, Y, T); m.setPosition(P.x - Y.x * 0.06, P.y - Y.y * 0.06, P.z - Y.z * 0.06);
    sleepers.setMatrixAt(i, m);
  }
  sleepers.frustumCulled = false;
  sleepers.onBeforeRender = rails.onBeforeRender;
  group.add(sleepers);

  return {
    group,
    update(t = 0) { shared.uTime.value = t; },
    dispose() { g.dispose(); sg.dispose(); railMat.dispose(); sleeperMat.dispose(); },
  };
}
