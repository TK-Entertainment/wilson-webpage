// 銀河鐵道的畫面（three.js）：天空與雲海、四條光的鐵軌、一列電車、三角標和站上的燈，最後統一調色。
// 調色照 D′ 定稿：抬黑位（偏藍紫）、降飽和、降對比、底部一層暖光霧、細顆粒；轉乘和上車是一道白光加滿天的碎鑽。
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { createSky } from "./three/sky";
import { createFx } from "./three/fx";
import { createEnvironment, createRails, createTrain } from "./three/train.js";
import { HUB, STRIDE, SUN, buildLamps, type Rail, type V3 } from "./rail-world";

export type DrawArgs = {
  eye: V3;
  dir: V3;
  fovy: number;
  time: number;
  dt: number;
  night: number; // 0 黃昏 – 1 夜
  fade: number; // 0 全黑 – 1
  flash: number; // 白光 0–1
  sizeK: number; // 三角標放大（從高處看路線圖時）
  tw: number; // 閃爍
  grain: number;
  rails: number; // 鐵軌亮度（首屏壓暗，不要穿過字標）
  calm: boolean; // 首屏和車票：特效少一點
  train: { line: number; s: number; dir: number; speed: number } | null;
};
export type Renderer = {
  termData: Float32Array;
  setTerms(): void;
  resize(w: number, h: number, dpr: number): void;
  draw(a: DrawArgs): void;
  sparkleAt(points: V3[]): void;
  dispose(): void;
};

// 三角標和燈：同一種點精靈；三角標背後帶一圈淡淡的暗，亮的黃昏天空上也看得清楚
const PT_VERT = /* glsl */ `
attribute vec3 aCol; attribute float aSize; attribute float aPh; attribute float aShape;
uniform float uScale, uTime, uTw, uMinPx, uMaxPx, uSizeK;
varying vec3 vCol; varying float vA; varying float vShape;
void main() {
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p;
  vShape = aShape;
  vCol = aCol;
  if (p.w < 0.8) { gl_PointSize = 0.0; vA = 0.0; return; }
  float px = aSize * (aShape > 0.5 ? uSizeK : 1.0) * uScale / p.w;
  float a = 1.0;
  if (px < uMinPx) { a = px / uMinPx; px = uMinPx; }
  px = min(px, uMaxPx);
  float sp = 0.7 + fract(aPh * 13.7) * 2.3;
  vA = a * (1.0 - uTw * (0.5 + 0.5 * sin(uTime * sp + aPh * 6.2831)));
  gl_PointSize = px;
}`;
const PT_FRAG = /* glsl */ `
varying vec3 vCol; varying float vA; varying float vShape;
float tri(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a, dark = 0.0;
  if (vShape < 0.5) {
    float d2 = dot(q, q);
    a = exp(-d2 * 9.0) + exp(-sqrt(d2) * 4.0) * 0.16;
  } else {
    float d = tri(vec2(q.x, -q.y - 0.06), 0.4);
    a = exp(-abs(d) * 20.0) * 1.15 + smoothstep(0.02, -0.06, d) * 0.3 + exp(-max(d, 0.0) * 4.5) * 0.2;
    dark = 0.38 * exp(-dot(q, q) * 2.6);
  }
  float m = (1.0 - smoothstep(0.82, 1.0, length(q))) * vA;
  gl_FragColor = vec4(vCol * a * m, dark * m);
}`;

const GRADE = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.035 },
    uFade: { value: 1 },
    uFlash: { value: 0 },
    uAspect: { value: 1 },
    uPx: { value: 1 },
    uWarm: { value: 0.13 },
    uSpeed: { value: 0 },
    uSun: { value: new THREE.Vector3(0.5, 0.5, 0) },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
uniform sampler2D tDiffuse;
uniform float uTime, uGrain, uFade, uFlash, uAspect, uPx, uWarm, uSpeed;
uniform vec3 uSun; // 太陽在畫面上的位置（xy）和強度（z）
varying vec2 vUv;
float h12(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
void main(){
  vec3 c = texture2D(tDiffuse, vUv).rgb;
  // 夕陽的光束：往太陽的方向取樣亮的地方（動畫裡的黃昏那種放射狀的光）
  if (uSun.z > 0.01) {
    vec2 st = (uSun.xy - vUv) / float(RAYS) * 0.85;
    vec2 uv = vUv; float ill = 0.0, dec = 1.0;
    for (int i = 0; i < RAYS; i++) {
      uv += st;
      vec3 sm = texture2D(tDiffuse, clamp(uv, 0.0, 1.0)).rgb;
      ill += max(0.0, dot(sm, vec3(0.333)) - 0.66) * dec;
      dec *= 0.93;
    }
    c += vec3(1.0, 0.82, 0.6) * ill * (0.6 / float(RAYS)) * uSun.z;
  }
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 0.84);                                   // 降飽和
  c = (c - 0.5) * 0.93 + 0.5;                                  // 降對比
  vec3 lift = vec3(0.052, 0.056, 0.098), gain = vec3(0.99, 0.965, 0.97);
  c = lift + clamp(c, 0.0, 1.0) * (gain - lift);               // 抬黑位、偏藍紫
  float b = pow(1.0 - vUv.y, 1.7);
  c = 1.0 - (1.0 - c) * (1.0 - vec3(1.0, 0.74, 0.5) * uWarm * b);   // 底部暖光霧
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= mix(1.0, 0.8, smoothstep(0.35, 1.15, length(q)));       // 暗角
  // 跟首頁同一種畫法：顏色收成幾階平塗，階跟階之間用不會動的顆粒接起來
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  vec3 ink = vec3(0.055, 0.078, 0.18), sea = vec3(0.16, 0.24, 0.46), dusk = vec3(0.78, 0.5, 0.42), sand = vec3(0.96, 0.75, 0.5), milk = vec3(1.0, 0.965, 0.88);
  vec3 pal = lum < 0.3 ? mix(ink, sea, lum / 0.3) : lum < 0.52 ? mix(sea, dusk, (lum - 0.3) / 0.22) : lum < 0.74 ? mix(dusk, sand, (lum - 0.52) / 0.22) : mix(sand, milk, min(1.0, (lum - 0.74) / 0.2));
  c = mix(c, pal, 0.52);
  float gr = h12(floor(gl_FragCoord.xy / max(1.0, uPx * 0.9)));
  float lv = 9.0;
  float l2 = max(0.001, dot(c, vec3(0.2126, 0.7152, 0.0722)));
  float st = l2 * lv;
  float edge = smoothstep(0.18, 0.82, fract(st));
  float flat2 = (floor(st) + step(gr, edge)) / lv;
  c *= mix(1.0, flat2 / l2, 0.62 * smoothstep(0.02, 0.12, l2));
  c += (gr - 0.5) * uGrain * 1.3;
  // 集中線：坐車跑快的時候，畫面邊緣一條條往中間的白線（每 1/10 秒換一次）
  if (uSpeed > 0.01) {
    float ang = atan(q.y, q.x) * 57.2958 + 180.0;
    float slot = floor(ang * 0.9);
    float on = step(0.86, h12(vec2(slot, floor(uTime * 10.0))));
    float thin = 1.0 - smoothstep(0.0, 0.28, abs(fract(ang * 0.9) - 0.5));
    float rr = length(q);
    c = mix(c, vec3(1.0, 0.98, 0.94), on * thin * smoothstep(0.42, 0.85, rr) * uSpeed * 0.32);
  }
  c *= uFade;
  if (uFlash > 0.001) {
    // 銀河ステーション：白光，像有人把藏起來的鑽石一口氣撒滿天空
    vec2 g = gl_FragCoord.xy / (uPx * 44.0);
    vec2 id = floor(g), f = fract(g) - 0.5;
    float r = h12(id);
    vec2 o = vec2(h12(id + 3.1), h12(id + 7.7)) - 0.5;
    float d = length(f - o * 0.6);
    vec2 e = f - o * 0.6;
    float sp = step(0.7, r) * (exp(-d * d * 420.0) + 0.3 * exp(-d * d * 60.0)
      + 0.4 * (exp(-abs(e.x) * 70.0 - abs(e.y) * 7.0) + exp(-abs(e.y) * 70.0 - abs(e.x) * 7.0))) * (0.4 + r);
    float rad = 1.0 - 0.35 * smoothstep(0.1, 1.0, length(q));
    c = mix(c, vec3(1.0, 0.985, 0.955) * rad, smoothstep(0.0, 1.0, uFlash) * 0.94);
    c += sp * smoothstep(0.0, 0.6, uFlash) * vec3(1.0, 0.95, 0.82) * 1.2;
  }
  gl_FragColor = vec4(c, 1.0);
}`,
};

export function makeRenderer(canvas: HTMLCanvasElement, rail: Rail, { quality }: { quality: number }): Renderer {
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
  if (!gl) throw new Error("WebGL2 不支援");
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(56, 1, 0.5, 20000);
  const sun = new THREE.Vector3(...SUN);
  const sky = createSky(renderer, scene, { quality, sun });
  const env = createEnvironment(THREE, renderer, { sun: [sun.x, 0.1, sun.z] });
  scene.environment = env;

  // ---- 鐵軌：每條路線一條，加上銀河車站那一圈 ----
  const tint = (css: string) => "#" + new THREE.Color("#ffe0bc").lerp(new THREE.Color(css), 0.3).getHexString();
  const curves: { curve: THREE.CatmullRomCurve3; len: number }[] = [];
  const rails: { group: THREE.Group; update(t: number): void; dispose(): void }[] = [];
  for (const ln of rail.lines) {
    const pts: THREE.Vector3[] = [];
    const P = ln.track.pts;
    for (let j = 0; j < P.length; j += 4) pts.push(new THREE.Vector3(...P[j]));
    if ((P.length - 1) % 4) pts.push(new THREE.Vector3(...P[P.length - 1]));
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal");
    curve.arcLengthDivisions = Math.ceil(ln.track.total / 1.5);
    curve.updateArcLengths();
    curves.push({ curve, len: curve.getLength() });
    const r = createRails(THREE, curve, { gauge: 1.4, color: tint(ln.css), fadeNear: 900, fadeFar: 5200, intensity: 1.5, minPx: 1.3 });
    scene.add(r.group);
    rails.push(r);
  }
  {
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < 48; j++) {
      const a = (j / 48) * Math.PI * 2;
      ring.push(new THREE.Vector3(HUB[0] + Math.cos(a) * 70, HUB[1], HUB[2] + Math.sin(a) * 70));
    }
    const c = new THREE.CatmullRomCurve3(ring, true, "centripetal");
    c.arcLengthDivisions = 800;
    c.updateArcLengths();
    curves.push({ curve: c, len: c.getLength() }); // 第 5 條（編號 4）：車站那一圈，首屏的電車在上面繞
    const r = createRails(THREE, c, { gauge: 1.4, color: "#ffe0bc", fadeNear: 900, fadeFar: 5200, intensity: 1.5, minPx: 1.3 });
    scene.add(r.group);
    rails.push(r);
  }

  // ---- 電車：只遠看（近拍的 3D 模型一看就假） ----
  const train = createTrain(THREE, { cars: 3, stripe: "#ee9b3c" });
  scene.add(train.group);

  // ---- 三角標和燈 ----
  const ptMat = new THREE.ShaderMaterial({
    vertexShader: PT_VERT,
    fragmentShader: PT_FRAG,
    uniforms: { uScale: { value: 500 }, uTime: { value: 0 }, uTw: { value: 0.38 }, uMinPx: { value: 2 }, uMaxPx: { value: 64 }, uSizeK: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const mkPoints = (data: Float32Array, dynamic: boolean) => {
    const ib = new THREE.InterleavedBuffer(data, STRIDE);
    if (dynamic) ib.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.InterleavedBufferAttribute(ib, 3, 0));
    g.setAttribute("aCol", new THREE.InterleavedBufferAttribute(ib, 3, 3));
    g.setAttribute("aSize", new THREE.InterleavedBufferAttribute(ib, 1, 6));
    g.setAttribute("aPh", new THREE.InterleavedBufferAttribute(ib, 1, 7));
    g.setAttribute("aShape", new THREE.InterleavedBufferAttribute(ib, 1, 8));
    const p = new THREE.Points(g, ptMat);
    p.frustumCulled = false;
    p.renderOrder = 10;
    scene.add(p);
    return { ib, g };
  };
  const termData = new Float32Array(rail.terms.length * STRIDE);
  const terms = mkPoints(termData, true);
  const lamps = mkPoints(buildLamps(rail), false);

  // ---- 後製 ----
  const hi = quality >= 0.75;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: hi ? 4 : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.62, 0.6, 0.84);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({ ...GRADE, defines: { RAYS: hi ? 18 : 10 } });
  composer.addPass(grade);
  const gu = grade.uniforms as typeof GRADE.uniforms;

  // ---- 特效（蒸汽、閃光、光點、流星、車頭燈） ----
  const fx = createFx(scene, quality);
  let W = 1,
    H = 1,
    DPR = 1;
  const look = new THREE.Vector3();
  const front = new THREE.Vector3(),
    fwd = new THREE.Vector3(),
    sunP = new THREE.Vector3(),
    camDir = new THREE.Vector3();
  return {
    termData,
    setTerms() {
      terms.ib.needsUpdate = true;
    },
    resize(w, h, dpr) {
      W = Math.max(1, w);
      H = Math.max(1, h);
      DPR = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(W, H, false);
      composer.setPixelRatio(dpr);
      composer.setSize(W, H);
      sky.resize(W, H);
    },
    draw(a) {
      camera.fov = (a.fovy * 180) / Math.PI;
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      camera.position.set(a.eye[0], a.eye[1], a.eye[2]);
      look.set(a.eye[0] + a.dir[0], a.eye[1] + a.dir[1], a.eye[2] + a.dir[2]);
      camera.lookAt(look);
      sky.update(camera, a.time, a.night);
      for (const r of rails) {
        r.update(a.time);
        r.group.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
          if (m?.uniforms?.uK) {
            m.userData.k ??= m.uniforms.uK.value;
            m.uniforms.uK.value = m.userData.k * a.rails;
          }
        });
      }
      let hasFront = false;
      if (a.train) {
        const { curve, len } = curves[a.train.line];
        train.group.visible = true;
        const u = a.train.s / len;
        const uu = curve.closed ? u - Math.floor(u) : Math.min(1, Math.max(0, u));
        train.place(curve, uu, a.train.dir);
        train.update(a.time, a.dt, a.train.speed);
        curve.getPointAt(uu, front);
        curve.getTangentAt(uu, fwd).multiplyScalar(a.train.dir);
        hasFront = true;
      } else train.group.visible = false;
      const speed01 = a.train ? Math.min(1, Math.abs(a.train.speed) / 100) : 0;
      const hScale = (H * DPR) / (2 * Math.tan(a.fovy / 2));
      fx.update({ camera, dt: a.dt, time: a.time, night: a.night, front: hasFront ? front : null, fwd: hasFront ? fwd : null, speed: a.calm ? 0.3 : speed01, hScale, dpr: DPR, calm: a.calm });
      // 太陽在畫面上的位置：在鏡頭前面、天還沒全黑時才有光束
      sunP.copy(camera.position).addScaledVector(sun, 1000).project(camera);
      camera.getWorldDirection(camDir);
      const facing = camDir.dot(sun);
      const onScreen = Math.max(0, 1 - Math.max(0, Math.abs(sunP.x) - 1) * 2) * Math.max(0, 1 - Math.max(0, Math.abs(sunP.y) - 1) * 2);
      gu.uSun.value.set(sunP.x * 0.5 + 0.5, sunP.y * 0.5 + 0.5, facing > 0 ? onScreen * Math.max(0, 1 - a.night * 1.6) * Math.min(1, facing * 3) : 0);
      gu.uSpeed.value = a.calm ? 0 : Math.max(0, (speed01 - 0.35) / 0.65);
      const u = ptMat.uniforms;
      u.uScale.value = (H * DPR) / (2 * Math.tan(a.fovy / 2));
      u.uTime.value = a.time;
      u.uTw.value = a.tw;
      u.uSizeK.value = a.sizeK;
      u.uMinPx.value = 2 * DPR;
      u.uMaxPx.value = 64 * DPR;
      gu.uTime.value = a.time;
      gu.uGrain.value = a.grain;
      gu.uFade.value = a.fade;
      gu.uFlash.value = a.flash;
      gu.uAspect.value = W / H;
      gu.uPx.value = DPR;
      // 底下的暖光是雲海反上來的：平視時才有，往下看路線圖時不要
      gu.uWarm.value = (0.07 + 0.08 * a.night) * Math.min(1, Math.max(0, 1 + a.dir[1] * 1.6));
      composer.render(a.dt);
    },
    sparkleAt(points) {
      fx.sparkleAt(points);
    },
    dispose() {
      fx.dispose();
      sky.dispose();
      for (const r of rails) r.dispose();
      train.dispose();
      terms.g.dispose();
      lamps.g.dispose();
      ptMat.dispose();
      env.dispose();
      composer.dispose();
      rt.dispose();
      renderer.dispose();
    },
  };
}
