// 銀河鐵道的特效（動畫感）：列車噴的星塵蒸汽、車後的閃光尾巴、車頭燈的十字光、浮游的光點、流星、到站時星座撒光。
// 兩個粒子池：蒸汽是一般混色（白色的團，受光面亮、背光面暗，像動畫的雲）；其他都是疊加的光。
import * as THREE from "three";

const PUFF_VERT = /* glsl */ `
attribute float aAge; attribute float aSize; attribute float aSeed;
uniform float uScale;
varying float vAge; varying float vSeed;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAge = aAge; vSeed = aSeed;
  gl_PointSize = aAge >= 1.0 ? 0.0 : min(aSize * uScale / max(1.0, -mv.z), 280.0);
}`;
const PUFF_FRAG = /* glsl */ `
uniform vec3 uLit; uniform vec3 uShade;
varying float vAge; varying float vSeed;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0; q.y = -q.y;
  float a = atan(q.y, q.x);
  // 邊緣有起伏（一團一團的），隨時間慢慢變形
  float bump = 0.07 * sin(a * 5.0 + vSeed * 6.3 + vAge * 3.0) + 0.05 * sin(a * 9.0 + vSeed * 2.1) + 0.03 * sin(a * 14.0 + vSeed * 11.0);
  float r = length(q) / (0.86 + bump);
  float body = 1.0 - smoothstep(0.88, 1.0, r);
  // 受光面在右上：兩階（動畫的雲那種明暗）
  float lit = smoothstep(-0.15, 0.25, dot(q, normalize(vec2(0.6, 0.8))) + 0.25 * (1.0 - r));
  vec3 col = mix(uShade, uLit, lit);
  float alpha = body * (1.0 - smoothstep(0.3, 1.0, vAge)) * smoothstep(0.0, 0.08, vAge) * 0.62;
  gl_FragColor = vec4(col * alpha, alpha);
}`;
const GLOW_VERT = /* glsl */ `
attribute float aAge; attribute float aSize; attribute float aSeed; attribute float aType; attribute vec3 aCol;
uniform float uScale; uniform float uTime; uniform float uPR;
varying float vAge; varying float vSeed; varying float vType; varying vec3 vCol;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  vAge = aAge; vSeed = aSeed; vType = aType; vCol = aCol;
  float px = aType > 2.5 ? aSize * uPR : aSize * uScale / max(1.0, -mv.z);   // 車頭燈用固定像素大小
  float cap = aType > 0.5 && aType < 1.5 ? 16.0 : 160.0;                      // 浮游的光點：近的時候不要變成一大團
  gl_PointSize = aAge >= 1.0 ? 0.0 : clamp(px, 1.5 * uPR, cap * uPR);
}`;
const GLOW_FRAG = /* glsl */ `
uniform float uTime;
varying float vAge; varying float vSeed; varying float vType; varying vec3 vCol;
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float d2 = dot(q, q);
  float fade = (1.0 - smoothstep(0.55, 1.0, vAge)) * smoothstep(0.0, 0.05, vAge);
  float a;
  if (vType < 0.5) {
    // 閃光：中心＋十字光芒，一閃一閃
    float tw = 0.55 + 0.45 * sin(uTime * 18.0 + vSeed * 40.0);
    float spike = exp(-abs(q.x) * 26.0) * exp(-abs(q.y) * 3.2) + exp(-abs(q.y) * 26.0) * exp(-abs(q.x) * 3.2);
    a = (exp(-d2 * 18.0) * 1.2 + spike * 0.8) * tw;
  } else if (vType < 1.5) {
    // 浮游的光點：軟的圓（散景）
    a = exp(-d2 * 3.5) * 0.26;
  } else if (vType < 2.5) {
    // 流星的尾巴
    a = exp(-d2 * 10.0);
  } else {
    // 車頭燈：亮的核心、大光暈、橫向長光芒
    float flare = exp(-abs(q.y) * 40.0) * exp(-abs(q.x) * 1.4) * 0.9 + exp(-abs(q.x) * 40.0) * exp(-abs(q.y) * 3.0) * 0.35;
    a = exp(-d2 * 30.0) * 1.6 + exp(-d2 * 4.0) * 0.25 + flare;
    fade = 1.0;
  }
  a *= (1.0 - smoothstep(0.85, 1.0, sqrt(d2))) * fade;
  gl_FragColor = vec4(vCol * a, 1.0);
}`;

type Pool = {
  n: number;
  pos: Float32Array;
  vel: Float32Array;
  age: Float32Array; // 0–1，1 以上是死的
  life: Float32Array;
  size: Float32Array;
  grow: Float32Array;
  seed: Float32Array;
  type: Float32Array;
  col: Float32Array;
  drag: Float32Array;
  geo: THREE.BufferGeometry;
  next: number;
};
const mkPool = (n: number, withColor: boolean): Pool => {
  const p: Pool = {
    n,
    pos: new Float32Array(n * 3),
    vel: new Float32Array(n * 3),
    age: new Float32Array(n).fill(2),
    life: new Float32Array(n).fill(1),
    size: new Float32Array(n),
    grow: new Float32Array(n),
    seed: new Float32Array(n).map(() => Math.random()),
    type: new Float32Array(n),
    col: new Float32Array(n * 3),
    drag: new Float32Array(n),
    geo: new THREE.BufferGeometry(),
    next: 0,
  };
  p.geo.setAttribute("position", new THREE.BufferAttribute(p.pos, 3).setUsage(THREE.DynamicDrawUsage));
  p.geo.setAttribute("aAge", new THREE.BufferAttribute(p.age, 1).setUsage(THREE.DynamicDrawUsage));
  p.geo.setAttribute("aSize", new THREE.BufferAttribute(p.size, 1).setUsage(THREE.DynamicDrawUsage));
  p.geo.setAttribute("aSeed", new THREE.BufferAttribute(p.seed, 1));
  if (withColor) {
    p.geo.setAttribute("aType", new THREE.BufferAttribute(p.type, 1).setUsage(THREE.DynamicDrawUsage));
    p.geo.setAttribute("aCol", new THREE.BufferAttribute(p.col, 3).setUsage(THREE.DynamicDrawUsage));
  }
  return p;
};
const spawn = (p: Pool) => {
  const i = p.next;
  p.next = (p.next + 1) % p.n;
  p.age[i] = 0;
  return i;
};

export type Fx = {
  update(a: {
    camera: THREE.PerspectiveCamera;
    dt: number;
    time: number;
    night: number;
    front: THREE.Vector3 | null; // 車頭位置
    fwd: THREE.Vector3 | null; // 車頭朝向
    speed: number; // 0–1
    hScale: number; // 畫面高度（裝置像素）/ (2 tan(fovy/2))
    dpr: number;
    calm: boolean; // 首屏、車票：少一點
  }): void;
  sparkleAt(points: [number, number, number][]): void;
  dispose(): void;
};

export function createFx(scene: THREE.Scene, quality: number): Fx {
  const puffs = mkPool(quality >= 0.75 ? 140 : 90, false);
  const glows = mkPool(quality >= 0.75 ? 900 : 520, true);
  const puffMat = new THREE.ShaderMaterial({
    vertexShader: PUFF_VERT,
    fragmentShader: PUFF_FRAG,
    uniforms: { uScale: { value: 500 }, uLit: { value: new THREE.Color(1.25, 1.18, 1.1) }, uShade: { value: new THREE.Color(0.62, 0.6, 0.72) } },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const glowMat = new THREE.ShaderMaterial({
    vertexShader: GLOW_VERT,
    fragmentShader: GLOW_FRAG,
    uniforms: { uScale: { value: 500 }, uTime: { value: 0 }, uPR: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const puffPts = new THREE.Points(puffs.geo, puffMat);
  const glowPts = new THREE.Points(glows.geo, glowMat);
  puffPts.frustumCulled = glowPts.frustumCulled = false;
  puffPts.renderOrder = 12;
  glowPts.renderOrder = 13;
  scene.add(puffPts, glowPts);

  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  const setCol = (p: Pool, i: number, r: number, g: number, b: number) => {
    p.col[i * 3] = r;
    p.col[i * 3 + 1] = g;
    p.col[i * 3 + 2] = b;
  };
  // 蒸汽一團
  const puff = (at: THREE.Vector3, big: number, inherit: THREE.Vector3 | null) => {
    const i = spawn(puffs);
    puffs.pos.set([at.x + rnd(0.6), at.y + rnd(0.3), at.z + rnd(0.6)], i * 3);
    const vx = rnd(1.4) + (inherit ? inherit.x * 0.25 : 0),
      vz = rnd(1.4) + (inherit ? inherit.z * 0.25 : 0);
    puffs.vel.set([vx, 5.5 + Math.random() * 3 * big, vz], i * 3);
    puffs.life[i] = 1.9 + Math.random() * 0.9 + big * 0.6;
    puffs.size[i] = 2.2 * big;
    puffs.grow[i] = (3.6 + Math.random() * 2.6) * big;
    puffs.drag[i] = 0.9;
  };
  // 一顆閃光
  const spark = (at: THREE.Vector3, spread: number, size: number, life: number, warm: number, v: THREE.Vector3 | null = null) => {
    const i = spawn(glows);
    glows.pos.set([at.x + rnd(spread), at.y + rnd(spread), at.z + rnd(spread)], i * 3);
    glows.vel.set(v ? [v.x, v.y, v.z] : [rnd(0.8), 0.6 + Math.random() * 1.2, rnd(0.8)], i * 3);
    glows.life[i] = life * (0.7 + Math.random() * 0.6);
    glows.size[i] = size * (0.6 + Math.random() * 0.8);
    glows.grow[i] = 0;
    glows.drag[i] = 0.5;
    glows.type[i] = 0;
    setCol(glows, i, 1.6, 1.25 + 0.15 * warm, 0.7 + 0.5 * (1 - warm));
  };
  // 浮游的光點（固定一批，繞著鏡頭回收）
  const MOTES = quality >= 0.75 ? 110 : 60;
  const motes: number[] = [];
  for (let k = 0; k < MOTES; k++) {
    const i = spawn(glows);
    glows.type[i] = 1;
    glows.life[i] = 1e9;
    glows.age[i] = 0.5;
    glows.size[i] = 0.5 + Math.random() * 0.9;
    glows.drag[i] = 1;
    setCol(glows, i, 0.9, 0.85, 0.75);
    motes.push(i);
  }
  // 車頭燈（一顆，固定像素大小）
  const head = spawn(glows);
  glows.type[head] = 3;
  glows.life[head] = 1e9;
  glows.size[head] = 46;
  setCol(glows, head, 1.4, 1.25, 1.0);

  const camPos = new THREE.Vector3();
  const lastFront = new THREE.Vector3();
  let hasLast = false,
    distAcc = 0,
    sparkAcc = 0,
    idle = 0,
    meteorT = 4,
    prevSpeed = 0;
  const tmp = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);

  const step = (p: Pool, dt: number, isGlow: boolean) => {
    for (let i = 0; i < p.n; i++) {
      if (p.age[i] >= 1) continue;
      if (isGlow && (p.type[i] === 1 || i === head)) continue;
      p.age[i] += dt / p.life[i];
      const d = Math.pow(p.drag[i], dt);
      p.vel[i * 3] *= d;
      p.vel[i * 3 + 1] *= d;
      p.vel[i * 3 + 2] *= d;
      p.pos[i * 3] += p.vel[i * 3] * dt;
      p.pos[i * 3 + 1] += p.vel[i * 3 + 1] * dt;
      p.pos[i * 3 + 2] += p.vel[i * 3 + 2] * dt;
      if (p.grow[i]) p.size[i] += p.grow[i] * dt;
    }
  };

  return {
    update(a) {
      const dt = Math.min(0.05, a.dt);
      a.camera.getWorldPosition(camPos);
      puffMat.uniforms.uScale.value = a.hScale;
      glowMat.uniforms.uScale.value = a.hScale;
      glowMat.uniforms.uTime.value = a.time;
      glowMat.uniforms.uPR.value = a.dpr;
      // 蒸汽的顏色：黃昏是暖白、背光帶紫；夜裡偏藍白
      const n = a.night;
      (puffMat.uniforms.uLit.value as THREE.Color).setRGB(0.92 - 0.3 * n, 0.84 - 0.18 * n, 0.76 + 0.02 * n);
      (puffMat.uniforms.uShade.value as THREE.Color).setRGB(0.38 - 0.18 * n, 0.36 - 0.15 * n, 0.5 - 0.14 * n);

      // ---- 列車：蒸汽、閃光尾巴、車頭燈 ----
      if (a.front && a.fwd) {
        const roof = tmp.copy(a.front).addScaledVector(up, 4.6).addScaledVector(a.fwd, -3);
        if (hasLast) {
          const moved = a.front.distanceTo(lastFront);
          distAcc += moved;
          sparkAcc += moved;
        }
        lastFront.copy(a.front);
        hasLast = true;
        // 發車的那一刻：一大團
        if (a.speed > 0.08 && prevSpeed <= 0.08) for (let k = 0; k < 3; k++) puff(roof, 1.15, null);
        prevSpeed = a.speed;
        // 跟噴氣聲一樣：走 16 單位噴一團
        if (distAcc > 16) {
          distAcc = 0;
          puff(roof, a.calm ? 0.8 : 1, a.fwd.clone().multiplyScalar(-a.speed * 20));
        }
        // 停著的時候：慢慢冒一點
        if (a.speed < 0.05) {
          idle += dt;
          if (idle > (a.calm ? 2.2 : 1.4)) {
            idle = 0;
            puff(roof, 0.6, null);
          }
        }
        // 閃光尾巴：走 1.6 單位一顆
        while (sparkAcc > 1.6) {
          sparkAcc -= 1.6;
          tmp.copy(a.front).addScaledVector(a.fwd, -6 - Math.random() * 26).addScaledVector(up, 0.5 + Math.random() * 3);
          spark(tmp, 1.6, 1.1, 1.6, 1 - n);
        }
        // 車頭燈
        glows.pos.set([a.front.x + a.fwd.x * 0.6, a.front.y + 1.6, a.front.z + a.fwd.z * 0.6], head * 3);
        glows.age[head] = 0.5;
        glows.size[head] = (a.calm ? 34 : 46) * (0.7 + 0.5 * n);
      } else glows.age[head] = 2;

      // ---- 浮游的光點：在鏡頭附近 60 單位的盒子裡，離開就換到另一邊 ----
      for (const i of motes) {
        const o = i * 3;
        let x = glows.pos[o] - camPos.x,
          y = glows.pos[o + 1] - camPos.y,
          z = glows.pos[o + 2] - camPos.z;
        if (Math.abs(x) > 60 || Math.abs(y) > 40 || Math.abs(z) > 60 || (x === 0 && y === 0 && z === 0)) {
          x = rnd(58);
          y = rnd(38);
          z = rnd(58);
        }
        const s = glows.seed[i];
        x += Math.sin(a.time * 0.3 + s * 20) * dt * 0.8;
        y += (0.5 + s * 0.6) * dt;
        z += Math.cos(a.time * 0.27 + s * 13) * dt * 0.8;
        glows.pos[o] = camPos.x + x;
        glows.pos[o + 1] = camPos.y + y;
        glows.pos[o + 2] = camPos.z + z;
        const warm = 1 - n;
        setCol(glows, i, (0.55 + 0.35 * warm) * (a.calm ? 0.7 : 1), 0.55 + 0.2 * warm, 0.6 + 0.3 * n);
      }

      // ---- 流星（夜裡，高處） ----
      if (n > 0.35 && !a.calm) {
        meteorT -= dt;
        if (meteorT < 0) {
          meteorT = 3 + Math.random() * 6;
          const dir = new THREE.Vector3(rnd(), 0.35 + Math.random() * 0.5, rnd()).normalize();
          const startP = camPos.clone().addScaledVector(dir, 1800);
          const vel = new THREE.Vector3(rnd(), -0.35 - Math.random() * 0.3, rnd()).normalize().multiplyScalar(900);
          // 頭沿路撒尾巴：一次排好 26 顆，時間錯開（用年齡往後推）
          for (let k = 0; k < 26; k++) {
            const i = spawn(glows);
            glows.type[i] = 2;
            glows.pos.set([startP.x + vel.x * k * 0.012, startP.y + vel.y * k * 0.012, startP.z + vel.z * k * 0.012], i * 3);
            glows.vel.set([vel.x * 0.04, vel.y * 0.04, vel.z * 0.04], i * 3);
            glows.life[i] = 0.5 + k * 0.012;
            glows.age[i] = -k * 0.012 / (0.5 + k * 0.012); // 晚一點才出現：像頭在往前跑
            glows.size[i] = 2.6 - k * 0.06;
            glows.drag[i] = 1;
            setCol(glows, i, 1.3, 1.3, 1.5);
          }
        }
      }

      step(puffs, dt, false);
      step(glows, dt, true);
      for (const p of [puffs, glows]) {
        (p.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
        (p.geo.attributes.aAge as THREE.BufferAttribute).needsUpdate = true;
        (p.geo.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
      }
      (glows.geo.attributes.aType as THREE.BufferAttribute).needsUpdate = true;
      (glows.geo.attributes.aCol as THREE.BufferAttribute).needsUpdate = true;
    },
    // 到站：星座的每顆星「キラッ」一下
    sparkleAt(points) {
      for (const [x, y, z] of points) {
        const at = new THREE.Vector3(x, y, z);
        for (let k = 0; k < 3; k++) spark(at, 4, 2.6, 1.1, 0.4, new THREE.Vector3(rnd(3), rnd(3), rnd(3)));
      }
    },
    dispose() {
      scene.remove(puffPts, glowPts);
      puffs.geo.dispose();
      glows.geo.dispose();
      puffMat.dispose();
      glowMat.dispose();
    },
  };
}
