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
  vec3 c = (vec3(0.30, 0.46, 0.95) * glow + vec3(0.55, 0.68, 1.0) * core * 0.55) * wave * vF * uK;
  gl_FragColor = vec4(c, min(1.0, max(c.r, max(c.g, c.b))));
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
};

export function makeRenderer(canvas: HTMLCanvasElement, P: Particles, nTerms: number) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl || gl.isContextLost()) return null;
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

  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE);
  gl.clearColor(0, 0, 0, 0);

  return {
    termData,
    maxPt,
    setTerms() {
      gl.bindBuffer(gl.ARRAY_BUFFER, terms);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, termData);
    },
    resize(w: number, h: number) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    },
    draw(d: DrawArgs) {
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
    },
    dispose() {
      [world, sky, terms, streak, river].forEach((b) => gl.deleteBuffer(b));
      gl.deleteProgram(pp);
      gl.deleteProgram(rp);
      gl.deleteProgram(lp);
      // 不呼叫 loseContext：開發模式會在同一個 canvas 上掛兩次，丟掉的 context 拿不回來
    },
  };
}
export type Renderer = NonNullable<ReturnType<typeof makeRenderer>>;
