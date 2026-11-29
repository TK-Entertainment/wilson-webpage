// 銀河鐵道的 WebGL：幾萬顆星用點精靈一次畫完，疊加混色；高速時用「現在」和「一瞬前」兩個鏡頭畫出星的拖尾。
import { RSTRIDE, STRIDE, cross, dot, norm, sub, type Particles, type V3 } from "./rail-world";

export type Mat = Float32Array;

export function perspective(fovy: number, aspect: number, near: number, far: number): Mat {
  const f = 1 / Math.tan(fovy / 2),
    m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}
export function lookAt(eye: V3, target: V3): Mat {
  const z = norm(sub(eye, target));
  const up: V3 = Math.abs(z[1]) > 0.995 ? [0, 0, -1] : [0, 1, 0];
  const x = norm(cross(up, z));
  const y = cross(z, x);
  const m = new Float32Array(16);
  m[0] = x[0];
  m[4] = x[1];
  m[8] = x[2];
  m[12] = -dot(x, eye);
  m[1] = y[0];
  m[5] = y[1];
  m[9] = y[2];
  m[13] = -dot(y, eye);
  m[2] = z[0];
  m[6] = z[1];
  m[10] = z[2];
  m[14] = -dot(z, eye);
  m[15] = 1;
  return m;
}
export function mulMat(a: Mat, b: Mat): Mat {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
// 世界座標 → 螢幕（CSS 像素）；在鏡頭後面就回傳 null
export function project(m: Mat, p: V3, W: number, H: number): [number, number, number] | null {
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  if (w < 0.5) return null;
  return [((x / w) * 0.5 + 0.5) * W, (1 - ((y / w) * 0.5 + 0.5)) * H, w];
}

const VS = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aSize; attribute float aPh; attribute float aFlow;
uniform mat4 uVP; uniform float uScale; uniform float uTime; uniform float uFade; uniform float uFog; uniform float uTw; uniform float uMinPx; uniform float uMaxPx; uniform float uSizeK;
varying vec3 vCol; varying float vA;
void main() {
  vec4 p = uVP * vec4(aPos, 1.0);
  gl_Position = p;
  vCol = aCol;
  if (p.w < 0.8) { gl_PointSize = 0.0; vA = 0.0; return; }
  float px = aSize * uSizeK * uScale / p.w;
  float a = 1.0;
  // 大顆的光暈靠太近會變成一團模糊，近處淡掉
  if (aSize > 1.5) a *= smoothstep(25.0, 150.0, p.w);
  if (px < uMinPx) { a = px / uMinPx; px = uMinPx; }
  px = min(px, uMaxPx);
  float sp = 0.7 + fract(aPh * 13.7) * 2.3;
  float tw = 1.0 - uTw * (0.5 + 0.5 * sin(uTime * sp + aPh * 6.2831));
  vec3 col = aCol;
  if (aFlow > -0.5) {
    // 河：光一波一波往下游流，波峰偶爾帶一點紫，像小說裡「紫色的細浪」
    float wv = smoothstep(0.72, 1.0, sin(aFlow * 0.05 - uTime * 1.7 + aPh * 1.6));
    col = col * (0.72 + 1.1 * wv) + vec3(0.22, 0.08, 0.42) * wv * step(0.55, fract(aPh * 3.1));
    tw = mix(tw, 1.0, 0.5);
  }
  float fog = 1.0 - uFog * smoothstep(1500.0, 4600.0, p.w);
  vA = a * tw * fog * uFade;
  vCol = col;
  gl_PointSize = px;
}`;
const FS = `
precision mediump float;
varying vec3 vCol; varying float vA;
uniform float uShape;
float tri(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}
void main() {
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float a;
  if (uShape < 0.5) {
    float d2 = dot(q, q);
    a = exp(-d2 * 9.0) + exp(-sqrt(d2) * 4.0) * 0.16;
  } else {
    // 三角標：發光的三角形外框，裡面淡淡地亮
    float d = tri(vec2(q.x, -q.y - 0.06), 0.4);
    a = exp(-abs(d) * 20.0) * 1.15 + smoothstep(0.02, -0.06, d) * 0.3 + exp(-max(d, 0.0) * 4.5) * 0.2;
  }
  a *= (1.0 - smoothstep(0.82, 1.0, length(q))) * vA;
  vec3 c = vCol * a;
  gl_FragColor = vec4(c, min(1.0, max(c.r, max(c.g, c.b))));
}`;
const LVS = `
attribute vec3 aPos; attribute vec3 aCol; attribute float aEnd;
uniform mat4 uVP; uniform mat4 uVPo; uniform float uK;
varying vec3 vCol; varying float vA;
void main() {
  vec4 now = uVP * vec4(aPos, 1.0);
  gl_Position = aEnd < 0.5 ? now : uVPo * vec4(aPos, 1.0);
  vA = uK * (1.0 - aEnd * 0.9) * (1.0 - smoothstep(80.0, 700.0, now.w)) * step(2.0, now.w);
  vCol = aCol;
}`;
const LFS = `
precision mediump float;
varying vec3 vCol; varying float vA;
void main() { vec3 c = vCol * vA; gl_FragColor = vec4(c, min(1.0, max(c.r, max(c.g, c.b)))); }`;
// 河面：橫向是高斯光帶，沿河有慢慢往下游流的明暗
const RVS = `
attribute vec3 aPos; attribute float aX; attribute float aU; attribute float aF;
uniform mat4 uVP; uniform float uFogK;
varying float vX; varying float vU; varying float vF;
void main() {
  vec4 p = uVP * vec4(aPos, 1.0);
  gl_Position = p;
  vX = aX; vU = aU;
  // 遠處淡掉；太近也淡掉，近處交給星砂，不然會變成一整片平的藍
  vF = aF * (1.0 - uFogK * smoothstep(1800.0, 5200.0, p.w)) * smoothstep(12.0, 170.0, p.w);
}`;
const RFS = `
precision mediump float;
varying float vX; varying float vU; varying float vF;
uniform float uTime; uniform float uK;
void main() {
  float edge = 1.0 - vX * vX; // 兩邊收到 0，不會有硬邊
  float core = exp(-vX * vX * 6.0) * edge;
  float glow = exp(-vX * vX * 2.2) * edge * 0.42;
  float wave = 0.72 + 0.22 * sin(vU * 0.022 - uTime * 0.9) + 0.12 * sin(vU * 0.083 + vX * 2.0 - uTime * 1.7);
  vec3 c = (vec3(0.22, 0.36, 0.85) * glow + vec3(0.5, 0.64, 1.0) * core * 0.42) * wave * vF * uK * 0.7;
  gl_FragColor = vec4(c, min(1.0, max(c.r, max(c.g, c.b))));
}`;

// ---------- 後製：光暈（dual filter）、調色、暗角、顆粒、色散 ----------
const PVS = `
attribute vec2 aP;
varying vec2 vUv;
void main() { vUv = aP * 0.5 + 0.5; gl_Position = vec4(aP, 0.0, 1.0); }`;
const DOWN = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex; uniform vec2 uTexel; uniform float uTh;
void main() {
  vec3 s = texture2D(uTex, vUv).rgb * 4.0;
  s += texture2D(uTex, vUv + vec2(-1.0, -1.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(1.0, -1.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(-1.0, 1.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(1.0, 1.0) * uTexel).rgb;
  s /= 8.0;
  if (uTh > 0.0) {
    float br = max(s.r, max(s.g, s.b));
    s *= smoothstep(uTh, uTh + 0.35, br);
  }
  gl_FragColor = vec4(s, 1.0);
}`;
const UPS = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex; uniform vec2 uTexel;
void main() {
  vec3 s = texture2D(uTex, vUv + vec2(-2.0, 0.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(-1.0, 1.0) * uTexel).rgb * 2.0;
  s += texture2D(uTex, vUv + vec2(0.0, 2.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(1.0, 1.0) * uTexel).rgb * 2.0;
  s += texture2D(uTex, vUv + vec2(2.0, 0.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(1.0, -1.0) * uTexel).rgb * 2.0;
  s += texture2D(uTex, vUv + vec2(0.0, -2.0) * uTexel).rgb;
  s += texture2D(uTex, vUv + vec2(-1.0, -1.0) * uTexel).rgb * 2.0;
  gl_FragColor = vec4(s / 12.0, 1.0);
}`;
const COMP = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uScene; uniform sampler2D uBloom;
uniform float uBloomK; uniform float uTime; uniform float uGrain; uniform float uVig; uniform float uCA; uniform float uExpo; uniform float uBg;
uniform vec2 uRes;
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec2 d = vUv - 0.5;
  float r2 = dot(d, d);
  vec2 off = d * uCA * r2;
  vec3 c = vec3(texture2D(uScene, vUv + off).r, texture2D(uScene, vUv).g, texture2D(uScene, vUv - off).b);
  vec3 b = texture2D(uBloom, vUv).rgb;
  // 夜空的底色：中間偏下一團很淡的藍
  vec2 q = d * vec2(uRes.x / uRes.y, 1.0);
  vec3 bg = vec3(0.006, 0.009, 0.022) + vec3(0.022, 0.034, 0.075) * exp(-dot(q - vec2(0.0, -0.12), q - vec2(0.0, -0.12)) * 3.2);
  vec3 col = (bg * uBg + c + b * uBloomK) * uExpo;
  col = aces(col);
  // 調色：暗部偏青藍、亮部偏暖
  float l = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(col * vec3(0.93, 0.98, 1.07), col * vec3(1.05, 1.0, 0.93), smoothstep(0.3, 0.85, l));
  col *= 1.0 - uVig * smoothstep(0.08, 0.5, r2);
  col += (hash(vUv * uRes + fract(uTime * 7.13) * 91.7) - 0.5) * uGrain;
  gl_FragColor = vec4(col, 1.0);
}`;

export type DrawArgs = {
  vp: Mat;
  vpOld: Mat;
  fovy: number;
  time: number;
  fade: number; // 全部的亮度（開場閃一下會大於 1）
  tw: number; // 閃爍程度
  streak: number; // 拖尾強度
  dpr: number;
  sizeK: number; // 從遠處看（路線圖）把星放大，旋臂才看得出來
  riverK: number; // 河面亮度
  fogK: number; // 遠處淡出的程度（路線圖從高處看時關掉）
  bloom: number; // 光暈強度
  grain: number; // 底片顆粒
  bg: number; // 夜空底色（0 = 透明，給首屏影片用）
};

export function makeRenderer(canvas: HTMLCanvasElement, P: Particles, nTerms: number) {
  const opts = { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" } as const;
  const gl = (canvas.getContext("webgl2", opts) ?? canvas.getContext("webgl", opts)) as WebGLRenderingContext | null;
  if (!gl || gl.isContextLost()) return null;
  const gl2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? gl : null;
  const sh = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = (v: string, f: string) => {
    const p = gl.createProgram()!;
    gl.attachShader(p, sh(gl.VERTEX_SHADER, v));
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, f));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? "link");
    return p;
  };
  const pp = prog(VS, FS);
  const lp = prog(LVS, LFS);
  const rp = prog(RVS, RFS);
  const U = (p: WebGLProgram, n: string) => gl.getUniformLocation(p, n);
  const u = {
    vp: U(pp, "uVP"),
    scale: U(pp, "uScale"),
    time: U(pp, "uTime"),
    fade: U(pp, "uFade"),
    fog: U(pp, "uFog"),
    tw: U(pp, "uTw"),
    minPx: U(pp, "uMinPx"),
    maxPx: U(pp, "uMaxPx"),
    sizeK: U(pp, "uSizeK"),
    shape: U(pp, "uShape"),
  };
  const lu = { vp: U(lp, "uVP"), vpo: U(lp, "uVPo"), k: U(lp, "uK") };
  const ru = { vp: U(rp, "uVP"), time: U(rp, "uTime"), k: U(rp, "uK"), fog: U(rp, "uFogK") };
  const RA = ["aPos", "aX", "aU", "aF"].map((n) => gl.getAttribLocation(rp, n));
  const A = ["aPos", "aCol", "aSize", "aPh", "aFlow"].map((n) => gl.getAttribLocation(pp, n));
  const LA = ["aPos", "aCol", "aEnd"].map((n) => gl.getAttribLocation(lp, n));
  const maxPt = (gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array)[1] || 64;

  const mk = (data: Float32Array, usage: number) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, data, usage);
    return b;
  };
  const world = mk(P.world.data, gl.STATIC_DRAW);
  const sky = mk(P.sky.data, gl.STATIC_DRAW);
  const termData = new Float32Array(nTerms * STRIDE);
  const terms = mk(termData, gl.DYNAMIC_DRAW);
  // 拖尾：每顆星兩個頂點，一個用現在的鏡頭、一個用一瞬前的鏡頭
  const sn = P.streak.n;
  const sd = new Float32Array(sn * 2 * 7);
  for (let i = 0; i < sn; i++)
    for (let e = 0; e < 2; e++) {
      const o = (i * 2 + e) * 7,
        s = i * STRIDE;
      sd.set(P.streak.data.subarray(s, s + 6), o);
      sd[o + 6] = e;
    }
  const streak = mk(sd, gl.STATIC_DRAW);
  const river = mk(P.river.data, gl.STATIC_DRAW);

  const bindPoints = (b: WebGLBuffer) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const sizes = [3, 3, 1, 1, 1];
    let off = 0;
    A.forEach((loc, i) => {
      if (loc < 0) {
        off += sizes[i];
        return;
      }
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, sizes[i], gl.FLOAT, false, STRIDE * 4, off * 4);
      off += sizes[i];
    });
  };
  const unbind = (locs: number[]) => locs.forEach((l) => l >= 0 && gl.disableVertexAttribArray(l));

  // ---- 後製用的畫布 ----
  const dp = prog(PVS, DOWN),
    up = prog(PVS, UPS),
    cp = prog(PVS, COMP);
  const tri = mk(new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const du = { tex: U(dp, "uTex"), texel: U(dp, "uTexel"), th: U(dp, "uTh"), a: gl.getAttribLocation(dp, "aP") };
  const uu = { tex: U(up, "uTex"), texel: U(up, "uTexel"), a: gl.getAttribLocation(up, "aP") };
  const cu = {
    scene: U(cp, "uScene"),
    bloom: U(cp, "uBloom"),
    k: U(cp, "uBloomK"),
    time: U(cp, "uTime"),
    grain: U(cp, "uGrain"),
    vig: U(cp, "uVig"),
    ca: U(cp, "uCA"),
    expo: U(cp, "uExpo"),
    bg: U(cp, "uBg"),
    res: U(cp, "uRes"),
    a: gl.getAttribLocation(cp, "aP"),
  };
  // 能用半精度浮點就用（亮的地方不會被截掉，光暈比較自然），不行就退回 8 位元
  const hdr = !!gl2 && !!gl.getExtension("EXT_color_buffer_float");
  type Target = { tex: WebGLTexture; fb: WebGLFramebuffer; w: number; h: number };
  const target = (w: number, h: number): Target | null => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    if (hdr && gl2) gl2.texImage2D(gl.TEXTURE_2D, 0, gl2.RGBA16F, w, h, 0, gl.RGBA, gl2.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    if (!ok) {
      gl.deleteTexture(tex);
      gl.deleteFramebuffer(fb);
      return null;
    }
    return { tex, fb, w, h };
  };
  let scene: Target | null = null;
  let levels: Target[] = [];
  let post = true;
  const freeTargets = () => {
    for (const t of [scene, ...levels]) {
      if (!t) continue;
      gl.deleteTexture(t.tex);
      gl.deleteFramebuffer(t.fb);
    }
    scene = null;
    levels = [];
  };
  const quad = (a: number) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, tri);
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(a);
  };

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  return {
    termData,
    maxPt,
    get post() {
      return post;
    },
    hdr,
    setTerms() {
      gl.bindBuffer(gl.ARRAY_BUFFER, terms);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, termData);
    },
    resize(w: number, h: number) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
      freeTargets();
      if (!post) return;
      scene = target(w, h);
      let lw = w,
        lh = h;
      for (let i = 0; i < 5 && scene; i++) {
        lw = Math.max(1, lw >> 1);
        lh = Math.max(1, lh >> 1);
        const t = target(lw, lh);
        if (!t) break;
        levels.push(t);
      }
      if (!scene || levels.length < 3) {
        freeTargets();
        post = false;
      }
    },
    draw(d: DrawArgs) {
      const on = post && !!scene;
      gl.bindFramebuffer(gl.FRAMEBUFFER, on ? scene!.fb : null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const scale = canvas.height / (2 * Math.tan(d.fovy / 2));
      gl.useProgram(pp);
      gl.uniformMatrix4fv(u.vp, false, d.vp);
      gl.uniform1f(u.scale, scale);
      gl.uniform1f(u.time, d.time);
      gl.uniform1f(u.tw, d.tw);
      gl.uniform1f(u.minPx, 1.3 * d.dpr);
      gl.uniform1f(u.maxPx, Math.min(maxPt, 90 * d.dpr));
      gl.uniform1f(u.shape, 0);
      // 天球：不受霧影響
      gl.uniform1f(u.fog, 0);
      gl.uniform1f(u.fade, Math.min(1, d.fade));
      gl.uniform1f(u.sizeK, 1);
      bindPoints(sky);
      gl.drawArrays(gl.POINTS, 0, P.sky.n);
      unbind(A);
      // 河面先畫，星砂疊在上面
      gl.useProgram(rp);
      gl.uniformMatrix4fv(ru.vp, false, d.vp);
      gl.uniform1f(ru.time, d.time);
      gl.uniform1f(ru.fog, d.fogK);
      gl.uniform1f(ru.k, Math.min(1.6, d.fade) * d.riverK);
      gl.bindBuffer(gl.ARRAY_BUFFER, river);
      {
        const sz = [3, 1, 1, 1];
        let off = 0;
        RA.forEach((loc, i) => {
          if (loc >= 0) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, sz[i], gl.FLOAT, false, RSTRIDE * 4, off * 4);
          }
          off += sz[i];
        });
      }
      gl.drawArrays(gl.TRIANGLES, 0, P.river.n);
      unbind(RA);
      gl.useProgram(pp);
      gl.uniform1f(u.fog, d.fogK);
      gl.uniform1f(u.fade, d.fade);
      gl.uniform1f(u.sizeK, d.sizeK);
      bindPoints(world);
      gl.drawArrays(gl.POINTS, 0, P.world.n);
      gl.uniform1f(u.shape, 1);
      gl.uniform1f(u.tw, d.tw * 0.4);
      gl.uniform1f(u.fade, Math.min(1.4, d.fade));
      bindPoints(terms);
      gl.drawArrays(gl.POINTS, 0, nTerms);
      unbind(A);
      if (d.streak > 0.01 && sn) {
        gl.useProgram(lp);
        gl.uniformMatrix4fv(lu.vp, false, d.vp);
        gl.uniformMatrix4fv(lu.vpo, false, d.vpOld);
        gl.uniform1f(lu.k, d.streak * Math.min(1, d.fade));
        gl.bindBuffer(gl.ARRAY_BUFFER, streak);
        const sz = [3, 3, 1];
        let off = 0;
        LA.forEach((loc, i) => {
          if (loc >= 0) {
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, sz[i], gl.FLOAT, false, 28, off * 4);
          }
          off += sz[i];
        });
        gl.drawArrays(gl.LINES, 0, sn * 2);
        unbind(LA);
      }
      if (!on) return;
      // 光暈：一路縮小（第一次只留亮的地方），再一路放大疊回去
      gl.disable(gl.BLEND);
      gl.useProgram(dp);
      gl.uniform1i(du.tex, 0);
      gl.activeTexture(gl.TEXTURE0);
      let src: Target = scene!;
      levels.forEach((t, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.viewport(0, 0, t.w, t.h);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform2f(du.texel, 1 / src.w, 1 / src.h);
        gl.uniform1f(du.th, i === 0 ? 0.55 : 0);
        quad(du.a);
        src = t;
      });
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(up);
      gl.uniform1i(uu.tex, 0);
      for (let i = levels.length - 2; i >= 0; i--) {
        const t = levels[i],
          lo = levels[i + 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
        gl.viewport(0, 0, t.w, t.h);
        gl.bindTexture(gl.TEXTURE_2D, lo.tex);
        gl.uniform2f(uu.texel, 0.5 / lo.w, 0.5 / lo.h);
        quad(uu.a);
      }
      // 合成到畫面
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(cp);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, scene!.tex);
      gl.uniform1i(cu.scene, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, levels[0].tex);
      gl.uniform1i(cu.bloom, 1);
      gl.uniform1f(cu.k, d.bloom);
      gl.uniform1f(cu.time, d.time);
      gl.uniform1f(cu.grain, d.grain);
      gl.uniform1f(cu.vig, 0.55);
      gl.uniform1f(cu.ca, 0.018);
      gl.uniform1f(cu.expo, hdr ? 0.95 : 1.05);
      gl.uniform1f(cu.bg, d.bg);
      gl.uniform2f(cu.res, canvas.width, canvas.height);
      quad(cu.a);
      gl.activeTexture(gl.TEXTURE0);
      gl.enable(gl.BLEND);
    },
    dispose() {
      [world, sky, terms, streak, river].forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(pp);
      gl.deleteProgram(rp);
      gl.deleteProgram(lp);
      [dp, up, cp].forEach((x) => gl.deleteProgram(x));
      gl.deleteBuffer(tri);
      freeTargets();
      // 不呼叫 loseContext：開發模式會在同一個 canvas 上掛兩次，丟掉的 context 拿不回來
    },
  };
}
export type Renderer = NonNullable<ReturnType<typeof makeRenderer>>;
