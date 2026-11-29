// 銀河鐵道的天空：黃昏的雲海（低處）和銀河（高處）是同一片天，鏡頭越高，天越暗、銀河越亮。
// 雲海和天空是一個全螢幕的光線步進，畫在較低解析度的 HDR 圖上當背景；銀河先烘成一張貼圖，在同一個步進裡取樣；
// 解析得出來的星是 GL 點，跟著鏡頭走（在無限遠）。全部是程式算的，沒有素材。
// 雲海出自「黃昏雲海」原型，銀河出自「星河軌道」原型（同一個 session 裡由其他代理做的），在這裡合成一個。
import * as THREE from "three";

const DEG = Math.PI / 180;

// ---------------------------------------------------------------- 雲海
const PALETTE = { zenith: "#0b1630", dusk: "#2b3f6b", peach: "#f2b98a", gold: "#ffcf7a", sun: "#fff4dc" };
const BASE = 0; // 雲頂的平均高度
const AMP = 230; // 雲浪起伏
const SOFT = 40; // 雲頂那層軟軟的厚度
const OCT = [
  [0.5, 1100],
  [0.28, 420],
  [0.13, 170],
  [0.055, 70],
];
const CELLS = 16;
const WIND = [2.2, 0.9];

function mulberry32(a: number) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 四張可以無縫重複的 Perlin 雜訊，塞進 RGBA8
function makeNoise(size: number, seed: number) {
  const data = new Uint8Array(size * size * 4);
  const meanAbs = [0, 0, 0, 0];
  const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  const vals = new Float32Array(size * size);
  for (let ch = 0; ch < 4; ch++) {
    const rnd = mulberry32(seed * 977 + ch * 7919 + 13);
    const gx = new Float32Array(CELLS * CELLS),
      gy = new Float32Array(CELLS * CELLS);
    for (let i = 0; i < CELLS * CELLS; i++) {
      const a = rnd() * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    let mx = 1e-6;
    for (let y = 0; y < size; y++) {
      const fy = ((y + 0.5) / size) * CELLS,
        iy = Math.floor(fy),
        ty = fy - iy,
        sy = fade(ty);
      const y0 = iy % CELLS,
        y1 = (iy + 1) % CELLS;
      for (let x = 0; x < size; x++) {
        const fx = ((x + 0.5) / size) * CELLS,
          ix = Math.floor(fx),
          tx = fx - ix,
          sx = fade(tx);
        const x0 = ix % CELLS,
          x1 = (ix + 1) % CELLS;
        const a = y0 * CELLS + x0,
          b = y0 * CELLS + x1,
          c = y1 * CELLS + x0,
          d = y1 * CELLS + x1;
        const n00 = gx[a] * tx + gy[a] * ty;
        const n10 = gx[b] * (tx - 1) + gy[b] * ty;
        const n01 = gx[c] * tx + gy[c] * (ty - 1);
        const n11 = gx[d] * (tx - 1) + gy[d] * (ty - 1);
        const v0 = n00 + (n10 - n00) * sx,
          v1 = n01 + (n11 - n01) * sx;
        const v = v0 + (v1 - v0) * sy;
        vals[y * size + x] = v;
        if (Math.abs(v) > mx) mx = Math.abs(v);
      }
    }
    let sum = 0;
    for (let i = 0; i < size * size; i++) {
      const byte = Math.round(((vals[i] / mx) * 0.5 + 0.5) * 255);
      data[i * 4 + ch] = byte;
      sum += Math.abs((byte / 255) * 2 - 1);
    }
    meanAbs[ch] = sum / (size * size);
  }
  return { data, meanAbs };
}

// Oklab：天色在 Oklab 裡混，暖色到藍色中間才不會變成灰紫（D 那張的毛病）
function toOklab(r: number, g: number, b: number): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function fromOklab(L: number, A: number, B: number): [number, number, number] {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}

// ---------------------------------------------------------------- 銀河（烘焙）
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p, int oct){
  float s=0.0, a=0.5;
  for(int i=0;i<7;i++){ if(i>=oct) break; s+=a*snoise(p); p=p*2.03+vec3(17.1,-3.7,8.3); a*=0.5; }
  return s;
}
`;

// 照銀河帶的座標烘：u＝繞銀極的經度（核心在 u＝.5），v＝離銀河帶中線的角度（靠近帶子的地方取樣比較密）
const BAKE_VERT = /* glsl */ `
precision highp float;
in vec3 position; in vec2 uv; out vec2 vUv;
void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const BAKE_FRAG = /* glsl */ `
precision highp float;
uniform float uRho, uW, uA0, uA1, uScale;
in vec2 vUv; out vec4 fragColor;
${NOISE}
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
float sq(float x){ return x*x; }
void main(){
  float phi = (vUv.x - 0.5) * 6.28318530718;
  float x = uW * tan(mix(uA0, uA1, vUv.y));
  float theta = clamp(uRho + x, 0.0, 3.14159265);
  vec3 d = vec3(sin(theta)*cos(phi), cos(theta), sin(theta)*sin(phi));
  float B = degrees(x);
  float L = degrees(phi);
  float aL = abs(L);
  float coreW = exp(-sq(aL/42.0));
  float Bc = B - 0.9*sin(radians(L)*2.0 + 0.6) - 0.4*sin(radians(L)*5.0 + 2.0);
  float h = mix(3.4, 6.6, coreW);
  float lon = 0.20 + 0.55*coreW + 0.30*exp(-sq((L-62.0)/22.0)) + 0.18*exp(-sq((L+58.0)/20.0)) + 0.08*exp(-sq((L-120.0)/30.0));
  lon *= 1.0 - 0.55*smoothstep(110.0, 175.0, aL);
  float thin = exp(-sq(Bc/h));
  float wide = exp(-abs(Bc)/(h*1.7));
  float halo = exp(-sq(Bc/(h*4.0)));
  vec3 band = vec3(0.0);
  if (abs(B) < 60.0) {
    vec3 p = d * vec3(1.0, 2.9, 1.0);
    vec3 pw = p + 0.05*vec3(snoise(p*3.0 + 3.1), snoise(p*3.0 + 7.3), snoise(p*3.0 + 1.9));
    float c1 = fbm(pw*4.5, 4);
    float c2 = fbm(pw*13.0 + 2.0, 3);
    float cl = 0.22 + 1.15*smoothstep(-0.40, 0.60, c1 + 0.40*c2);
    float gran = 0.80 + 0.40*smoothstep(-0.5, 0.5, fbm(pw*55.0 + 9.0, 2));
    float disc = lon * (thin*cl*gran + wide*0.30*(0.5 + 0.5*cl) + halo*0.06);
    float bul  = exp(-pow(sq(aL/9.5) + sq(Bc/6.0), 0.7));
    float bulC = exp(-(sq(L/4.0) + sq(Bc/2.6)));
    float bm = 0.8 + 0.4*smoothstep(-0.5, 0.6, c2);
    float laneC = 0.5 + 0.9*sin(radians(L)*1.7 + 0.3);
    float laneW = mix(0.9, 2.4, coreW) * (0.8 + 0.5*smoothstep(-0.4, 0.4, snoise(pw*2.0 + 40.0)));
    float lane = exp(-sq((Bc - laneC)/laneW));
    float riftN = fbm(pw*9.0 + 13.0, 5);
    float rift = smoothstep(0.48, 0.90, lane*(0.40 + 0.75*smoothstep(-0.5, 0.5, snoise(pw*2.4 + 5.0))) + 0.60*riftN);
    float riftOn = smoothstep(-0.30, 0.30, snoise(pw*2.2 + 77.0));
    rift *= mix(riftOn*0.85, 1.0, smoothstep(0.55, 0.95, coreW + 0.45*exp(-sq((L-50.0)/22.0))));
    float pn = fbm(pw*6.0 + 21.0, 5);
    float patches = smoothstep(0.10, 0.55, pn) * exp(-sq(Bc/(h*1.3)));
    float rid = 1.0 - abs(fbm(pw*5.0 + 4.0, 5));
    float fingers = smoothstep(0.83, 0.97, rid) * coreW * exp(-sq(Bc/13.0)) * smoothstep(-0.2, 0.4, pn);
    float rag = smoothstep(-0.45, 0.45, fbm(pw*26.0 + 61.0, 3));
    float tau = (rift*1.9 + patches*0.85) * (0.45 + 0.75*rag) + fingers*1.1*(0.6 + 0.6*rag);
    vec3 gold  = lin(vec3(1.000, 0.812, 0.541));
    vec3 warmW = lin(vec3(1.000, 0.910, 0.780));
    vec3 coolW = lin(vec3(0.830, 0.875, 1.000));
    vec3 blueA = lin(vec3(0.690, 0.790, 1.000));
    float young = smoothstep(0.1, 0.6, fbm(pw*3.0 + 23.0, 3));
    vec3 discCol = mix(coolW, warmW, smoothstep(0.0, 1.0, coreW)*0.9);
    discCol = mix(discCol, blueA, young*0.35*(1.0 - coreW));
    band = discCol*disc*0.44 + gold*(bul*0.42*bm + bulC*0.30);
    vec3 T = exp(-tau * vec3(0.82, 1.0, 1.25));
    band *= T;
    vec3 brown = lin(vec3(0.24, 0.18, 0.13));
    band += brown * clamp(tau, 0.0, 2.0) * (thin*0.5 + wide*0.3) * (0.25 + lon) * 0.035;
  }
  fragColor = vec4(pow(clamp(band/uScale, 0.0, 1.0), vec3(1.0/2.2)), 1.0);
}
`;

// ---------------------------------------------------------------- 背景：天空＋雲海＋銀河
const BG_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;
const BG_FRAG = /* glsl */ `
varying vec2 vUv;
uniform mat4 uCamWorld;
uniform mat4 uProjInv;
uniform vec3 uCamPos;
uniform float uTime;
uniform sampler2D uNoise;
uniform float uHMean;
uniform float uNight;
uniform sampler2D uGal;
uniform mat3 uBasis;
uniform float uRho, uW, uA0, uA1, uGalScale;
uniform vec3 uSun;
uniform vec3 cPeach; uniform vec3 cGold; uniform vec3 cSun; uniform vec3 cDusk; uniform vec3 cZen;
uniform vec3 kZen; uniform vec3 kDuskLo; uniform vec3 kDuskHi; uniform vec3 kPale;
uniform vec3 kPeach; uniform vec3 kRose; uniform vec3 kHot;

const float BASE = ${BASE.toFixed(1)};
const float AMP = ${AMP.toFixed(1)};
const float SOFT = ${SOFT.toFixed(1)};
const float FAR = 16000.0;
const vec3 NIGHT_TOP = vec3(0.0085, 0.012, 0.028);

vec3 fromLab(vec3 lab) {
  vec3 lms = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480) * lab;
  lms = lms * lms * lms;
  return mat3(4.0767416621, -1.2684380046, -0.0041960863, -3.3077115913, 2.6097574011, -0.7034186147, 0.2309699292, -0.3413193965, 1.7076147010) * lms;
}

// 黃昏的天：地平線金色 → 桃色 → 暖白的霧 → 暮色藍 → 天頂深藍（都在 Oklab 裡混）
vec3 skyCol(vec3 rd, bool withDisc) {
  float y = max(rd.y, 0.0);
  float mu = dot(rd, uSun);
  vec2 h = rd.xz; float hl = length(h);
  float az = hl > 1e-4 ? dot(h / hl, normalize(uSun.xz)) * 0.5 + 0.5 : 0.5;
  float azs = az * az;
  float wI = mix(0.55, 1.0, pow(az, 1.5));
  vec3 lab = mix(mix(kDuskLo, kDuskHi, azs), kZen, smoothstep(0.0, 0.62, pow(y, 0.8)));
  lab = mix(lab, kPale * wI, exp(-y * 6.5) * azs * 0.85);
  vec3 peachS = mix(kRose, kPeach, smoothstep(0.15, 0.85, az)) * wI;
  lab = mix(lab, peachS, exp(-y * mix(22.0, 12.0, azs)));
  lab = mix(lab, mix(peachS, kHot * wI, azs), exp(-y * mix(60.0, 34.0, azs)) * mix(0.35, 1.0, az));
  vec3 col = max(fromLab(lab), 0.0);
  // 背對太陽那邊的地平線上：一條淡淡的粉紅（維納斯帶）
  float anti = (1.0 - az) * (1.0 - az);
  col += cPeach * 0.03 * anti * exp(-pow((y - 0.09) / 0.05, 2.0));
  vec3 hot = fromLab(kHot);
  float s = max(mu, 0.0);
  col += hot * (0.035 * pow(s, 10.0) + 0.20 * pow(s, 60.0));
  col += mix(hot, cSun, 0.5) * (0.16 * pow(s, 140.0) + 0.22 * pow(s, 600.0) + 0.5 * pow(s, 2200.0));
  col += cSun * 2.0 * pow(s, 7000.0);
  if (withDisc) col += mix(cGold, cSun, 0.8) * 26.0 * smoothstep(0.99993, 0.999958, mu);
  return col;
}
// 夜：天頂深藍，地平線上還留著雲海反上來的暖光
vec3 nightCol(vec3 rd, vec3 dayHaze) {
  float y = max(rd.y, 0.0);
  return mix(dayHaze * 0.3, NIGHT_TOP, smoothstep(0.0, 0.34, pow(y, 0.85)));
}
vec3 galaxy(vec3 d) {
  vec3 l = uBasis * d;
  float theta = acos(clamp(l.y, -1.0, 1.0));
  float phi = atan(l.z, l.x);
  float u = phi / 6.28318530718 + 0.5;
  float x = theta - uRho;
  float v = (atan(x / uW) - uA0) / (uA1 - uA0);
  float u2 = fract(u + 0.5);
  vec2 dx = vec2(dFdx(u), dFdx(v)), dy = vec2(dFdy(u), dFdy(v));
  float dx2 = dFdx(u2), dy2 = dFdy(u2);
  if (abs(dx2) < abs(dx.x)) dx.x = dx2;
  if (abs(dy2) < abs(dy.x)) dy.x = dy2;
  vec3 c = textureGrad(uGal, vec2(u, v), dx, dy).rgb;
  return pow(c, vec3(2.2)) * uGalScale;
}

const mat2 RA = mat2(0.80, 0.60, -0.60, 0.80);
const mat2 RB = mat2(0.36, -0.93, 0.93, 0.36);
const mat2 RC = mat2(-0.53, 0.85, -0.85, -0.53);
float bil(float n) { return abs(n * 2.0 - 1.0); }
float cloudH(vec2 xz, float lod) {
  vec2 w = uTime * vec2(${WIND[0].toFixed(2)}, ${WIND[1].toFixed(2)});
  float h = ${OCT[0][0].toFixed(3)} * bil(texture2D(uNoise, (xz + w) * ${(1 / (CELLS * OCT[0][1])).toExponential(6)}).r);
  h += ${OCT[1][0].toFixed(3)} * bil(texture2D(uNoise, (RA * xz + w * 1.4) * ${(1 / (CELLS * OCT[1][1])).toExponential(6)}).g);
  h += ${OCT[2][0].toFixed(3)} * mix(bil(texture2D(uNoise, (RB * xz - w * 0.7) * ${(1 / (CELLS * OCT[2][1])).toExponential(6)}).b), 0.33, lod);
  if (lod < 0.99) h += ${OCT[3][0].toFixed(3)} * mix(bil(texture2D(uNoise, (RC * xz + w * 1.9) * ${(1 / (CELLS * OCT[3][1])).toExponential(6)}).a), 0.33, lod);
  else h += ${OCT[3][0].toFixed(3)} * 0.33;
  return BASE + (h - uHMean) * AMP;
}
float cloudHLo(vec2 xz) {
  vec2 w = uTime * vec2(${WIND[0].toFixed(2)}, ${WIND[1].toFixed(2)});
  float h = ${OCT[0][0].toFixed(3)} * bil(texture2D(uNoise, (xz + w) * ${(1 / (CELLS * OCT[0][1])).toExponential(6)}).r);
  h += ${OCT[1][0].toFixed(3)} * bil(texture2D(uNoise, (RA * xz + w * 1.4) * ${(1 / (CELLS * OCT[1][1])).toExponential(6)}).g);
  h += (${OCT[2][0].toFixed(3)} + ${OCT[3][0].toFixed(3)}) * 0.33;
  return BASE + (h - uHMean) * AMP;
}
float hg(float mu, float g) { float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * mu, 1.5); }

void main() {
  vec4 v = uProjInv * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 rd = normalize(mat3(uCamWorld) * (v.xyz / v.w));
  vec3 ro = uCamPos;
  // 銀河先取樣（取樣要用到微分，不能放在分支裡）
  vec3 gal = galaxy(rd) * smoothstep(-0.035, 0.07, rd.y) * mix(0.1, 1.0, uNight);

  vec3 hazeDay = skyCol(rd, false);
  vec3 sky = mix(skyCol(rd, true), nightCol(rd, hazeDay), uNight) + gal;
  // 從高處往下看：雲海暗下來、偏藍，只有朝太陽那邊的雲頂還留一點暖光
  vec3 haze = mix(hazeDay, hazeDay * 0.07 + vec3(0.016, 0.022, 0.045), uNight);

  float TOP = BASE + (1.0 - uHMean) * AMP;
  float BOT = BASE - uHMean * AMP - SOFT;
  float tIn, tOut;
  if (rd.y < -1e-5) {
    tIn = max((ro.y - TOP) / -rd.y, 0.0);
    tOut = (ro.y - BOT) / -rd.y;
  } else {
    if (ro.y > TOP) { gl_FragColor = vec4(sky, 1.0); return; }
    tIn = 0.0;
    tOut = rd.y > 1e-5 ? (TOP - ro.y) / rd.y : FAR;
  }
  tOut = min(tOut, FAR);
  if (tIn >= tOut) { gl_FragColor = vec4(sky, 1.0); return; }

  float mu = dot(rd, uSun);
  float phase = mix(hg(mu, -0.15), hg(mu, 0.65), 0.3);
  vec2 L2 = normalize(uSun.xz);
  float dim = 1.0 - 0.72 * uNight;
  vec3 sunC = vec3(1.0, 0.52, 0.2) * 1.2 * (1.0 - 0.88 * uNight);
  vec3 ambTop = (cDusk * 1.5 + cPeach * 0.03 * (1.0 - uNight)) * dim;
  vec3 ambLow = (cDusk * 0.55 + cZen * 0.45) * dim;
  vec3 mistC = mix(haze, cDusk * 1.5 * dim, 0.45);

  float jit = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  float t = tIn + jit * 8.0;
  vec4 acc = vec4(0.0);
  float slope = 0.55;
  for (int i = 0; i < STEPS; i++) {
    if (t > tOut || acc.a > 0.985) break;
    vec3 p = ro + rd * t;
    float lod = smoothstep(1800.0, 7000.0, t);
    float Y = cloudH(p.xz, lod);
    float dy = p.y - Y;
    float stepMin = 5.0 + t * 0.011;
    if (dy > 0.0) {
      t += max(dy / (max(-rd.y, 0.0) + slope), stepMin);
      continue;
    }
    float den = clamp(-dy / SOFT, 0.0, 1.0);
    float Y1 = cloudH(p.xz + L2 * 50.0, lod);
    float o1 = clamp((Y1 - (p.y + uSun.y * 50.0)) / (SOFT * 0.6), 0.0, 1.6);
#if QUALITY_HI
    float Y2 = cloudHLo(p.xz + L2 * 260.0);
    float o2 = clamp((Y2 - (p.y + uSun.y * 260.0)) / (SOFT * 1.6), 0.0, 1.0);
#else
    float o2 = 0.0;
#endif
    float vis = exp(-4.0 * o1) * (1.0 - 0.8 * o2);
    float hf = clamp((p.y - (BASE - 90.0)) / 200.0, 0.0, 1.0);
    vec3 amb = mix(ambLow, ambTop, hf) * (1.0 - 0.5 * den);
    float ph = mix(phase, 0.7, smoothstep(0.0, 0.6, den));
    vec3 c = amb + sunC * vis * ph * (0.2 + 0.8 * hf);
    float mist = smoothstep(30.0, -120.0, p.y) * 0.5;
    c = mix(c, mistC, mist);
    float fog = 1.0 - exp(-pow(t / 4800.0, 1.3));
    c = mix(c, haze, fog);
    float a = 1.0 - exp(-den * 0.075 * stepMin);
    acc.rgb += (1.0 - acc.a) * a * c;
    acc.a += (1.0 - acc.a) * a;
    t += stepMin;
  }
  vec3 col = acc.rgb + (1.0 - acc.a) * (rd.y < 0.0 ? haze : sky);
  gl_FragColor = vec4(col, 1.0);
}
`;

// ---------------------------------------------------------------- 星（GL 點，在無限遠）
const STAR_VERT = /* glsl */ `
uniform float uPR, uNight;
uniform vec3 uSun;
attribute vec3 aColor;
attribute vec3 aShape;
varying vec3 vColor; varying vec2 vShape; varying float vSpk;
void main(){
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  vSpk = aShape.z > 0.0 ? 2.6 : 1.0; // 亮的星：點放大，留位置給十字光
  vec3 d = normalize(position);
  float hor = smoothstep(-0.03, 0.07, d.y);
  // 黃昏時只有高處、離太陽遠的星看得到
  float day = smoothstep(0.25, 0.8, d.y) * (1.0 - smoothstep(0.2, 0.9, dot(d, uSun))) * 0.3;
  float vis = hor * mix(day, 1.0, uNight);
  gl_PointSize = vis < 0.003 ? 0.0 : max(1.0, aShape.x * 2.0 * uPR) * vSpk;
  vColor = aColor * vis;
  vShape = aShape.yz;
}
`;
const STAR_FRAG = /* glsl */ `
varying vec3 vColor; varying vec2 vShape; varying float vSpk;
void main(){
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  vec2 c = q * vSpk;
  float r2 = dot(c, c);
  float a = r2 > 1.0 ? 0.0 : exp(-r2 * vShape.x) + vShape.y * exp(-r2 * 3.2) * (1.0 - r2);
  if (vSpk > 1.5) a += (exp(-abs(q.x) * 34.0) * exp(-abs(q.y) * 2.6) + exp(-abs(q.y) * 34.0) * exp(-abs(q.x) * 2.6)) * 0.22;
  if (a <= 0.0) discard;
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

const srgbToLin = (c: number) => Math.pow(c, 2.2);
const SPECTRAL: [number, number[]][] = [
  [0.07, [0.62, 0.71, 1.0]],
  [0.17, [0.76, 0.83, 1.0]],
  [0.24, [0.93, 0.95, 1.0]],
  [0.22, [1.0, 0.95, 0.9]],
  [0.22, [1.0, 0.84, 0.66]],
  [0.08, [1.0, 0.76, 0.52]],
];
function starColor(rand: () => number, sat = 0.75) {
  const r = rand();
  let acc = 0,
    c = SPECTRAL[2][1];
  for (const [w, col] of SPECTRAL) {
    acc += w;
    if (r <= acc) {
      c = col;
      break;
    }
  }
  const white = [0.933, 0.953, 1.0];
  return c.map((v, i) => srgbToLin(white[i] + (v - white[i]) * sat));
}
function spriteFor(s: number) {
  const Psat = 1.4;
  let peak = s,
    sigma = 0.62,
    halo = 0;
  if (s > Psat) {
    peak = Psat * (1 + 0.16 * Math.log2(s / Psat));
    sigma = 0.62 * Math.sqrt(s / peak);
    halo = Math.min(0.07, 0.025 * Math.log2(s / Psat));
  }
  const radius = Math.max(1.45, sigma * 3.0 + (halo > 0 ? 3 + 2.2 * Math.log2(s / Psat) : 0));
  const core = (radius * radius) / (2 * sigma * sigma);
  return { radius, core, halo: halo / Math.max(peak, 1e-3), peak };
}

export type Sky = {
  update(camera: THREE.PerspectiveCamera, t: number, night: number): void;
  resize(w: number, h: number): void;
  dispose(): void;
  heightAt(x: number, z: number, t?: number): number;
  sun: THREE.Vector3;
};

export function createSky(renderer: THREE.WebGLRenderer, scene: THREE.Scene, { quality = 1, sun }: { quality?: number; sun: THREE.Vector3 }): Sky {
  const q = Math.min(1, Math.max(0.25, quality));
  const hi = q >= 0.75;
  const dispose: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(o: T) => (dispose.push(o), o);
  const col = (hex: string) => new THREE.Color(hex);
  const pal = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, col(v)])) as Record<keyof typeof PALETTE, THREE.Color>;
  const lin = (c: THREE.Color, k = 1): [number, number, number] => [c.r * k, c.g * k, c.b * k];
  const mixL = (a: number[], b: number[], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const LAB = {
    kZen: toOklab(...lin(pal.zenith, 2.6)),
    kDuskLo: toOklab(...lin(pal.dusk, 1.6)),
    kDuskHi: toOklab(...lin(pal.dusk, 2.5)),
    kPale: toOklab(...lin(pal.sun, 0.3)),
    kPeach: toOklab(...lin(pal.peach)),
    kRose: toOklab(...mixL(lin(pal.peach), lin(pal.dusk, 2.6), 0.55)),
    kHot: toOklab(1.0, 0.47, 0.15),
  };
  const sunDir = sun.clone().normalize();

  // ---- 雲的雜訊 ----
  const nSize = hi ? 512 : 256;
  const noise = makeNoise(nSize, 7);
  const noiseTex = keep(new THREE.DataTexture(noise.data, nSize, nSize, THREE.RGBAFormat, THREE.UnsignedByteType));
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.minFilter = noiseTex.magFilter = THREE.LinearFilter;
  noiseTex.generateMipmaps = false;
  noiseTex.needsUpdate = true;
  const hMean = OCT.reduce((s, o, i) => s + o[0] * noise.meanAbs[i], 0);
  const rotA = [0.8, 0.6, -0.6, 0.8],
    rotB = [0.36, -0.93, 0.93, 0.36],
    rotC = [-0.53, 0.85, -0.85, -0.53];
  const mat2mul = (m: number[], x: number, z: number) => [m[0] * x + m[2] * z, m[1] * x + m[3] * z];
  const sampleCh = (u: number, v: number, ch: number) => {
    const fx = u * nSize - 0.5,
      fy = v * nSize - 0.5;
    const ix = Math.floor(fx),
      iy = Math.floor(fy),
      tx = fx - ix,
      ty = fy - iy;
    const w = (i: number) => ((i % nSize) + nSize) % nSize;
    const g = (x: number, y: number) => noise.data[(w(y) * nSize + w(x)) * 4 + ch] / 255;
    const a = g(ix, iy),
      b = g(ix + 1, iy),
      c = g(ix, iy + 1),
      d = g(ix + 1, iy + 1);
    return (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  };
  const heightAt = (x: number, z: number, t = 0) => {
    const wx = t * WIND[0],
      wz = t * WIND[1];
    const bil = (n: number) => Math.abs(n * 2 - 1);
    let h = 0;
    let s = 1 / (CELLS * OCT[0][1]);
    h += OCT[0][0] * bil(sampleCh((x + wx) * s, (z + wz) * s, 0));
    let [px, pz] = mat2mul(rotA, x, z);
    s = 1 / (CELLS * OCT[1][1]);
    h += OCT[1][0] * bil(sampleCh((px + wx * 1.4) * s, (pz + wz * 1.4) * s, 1));
    [px, pz] = mat2mul(rotB, x, z);
    s = 1 / (CELLS * OCT[2][1]);
    h += OCT[2][0] * bil(sampleCh((px - wx * 0.7) * s, (pz - wz * 0.7) * s, 2));
    [px, pz] = mat2mul(rotC, x, z);
    s = 1 / (CELLS * OCT[3][1]);
    h += OCT[3][0] * bil(sampleCh((px + wx * 1.9) * s, (pz + wz * 1.9) * s, 3));
    return BASE + (h - hMean) * AMP;
  };

  // ---- 銀河的方向：拱在背對太陽的那一邊（到站時鏡頭朝那邊看），核心偏一側靠近地平線 ----
  const sunAz = Math.atan2(sunDir.x, -sunDir.z) / DEG;
  const dirAzEl = (az: number, el: number) => new THREE.Vector3(Math.sin(az * DEG) * Math.cos(el * DEG), Math.sin(el * DEG), -Math.cos(az * DEG) * Math.cos(el * DEG));
  const rho = 52 * DEG;
  const P = dirAzEl(sunAz + 180 + 10, -28).normalize();
  const want = dirAzEl(sunAz + 180 + 48, -4);
  const tang = want.clone().addScaledVector(P, -want.dot(P)).normalize();
  const C = P.clone().multiplyScalar(Math.cos(rho)).addScaledVector(tang, Math.sin(rho)).normalize();
  const X = tang.clone(),
    Y = P.clone(),
    Z = new THREE.Vector3().crossVectors(X, Y).normalize();
  const basis = new THREE.Matrix3().set(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z);
  const bandW = 0.36;
  const A0 = Math.atan(-rho / bandW),
    A1 = Math.atan((Math.PI - rho) / bandW);
  const SCALE = 2.4;

  // ---- 烘銀河（分 8 條烘，避免手機 GPU 逾時） ----
  const texW = hi ? 4096 : 2048;
  const texH = Math.round(texW * 0.375);
  const bakeMat = keep(
    new THREE.RawShaderMaterial({
      glslVersion: THREE.GLSL3,
      vertexShader: BAKE_VERT,
      fragmentShader: BAKE_FRAG,
      uniforms: { uRho: { value: rho }, uW: { value: bandW }, uA0: { value: A0 }, uA1: { value: A1 }, uScale: { value: SCALE } },
      depthTest: false,
      depthWrite: false,
    }),
  );
  const bakeGeo = keep(new THREE.PlaneGeometry(2, 2));
  const bakeQuad = new THREE.Mesh(bakeGeo, bakeMat);
  bakeQuad.frustumCulled = false;
  const bakeScene = new THREE.Scene();
  bakeScene.add(bakeQuad);
  const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const galRT = keep(
    new THREE.WebGLRenderTarget(texW, texH, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      generateMipmaps: true,
      depthBuffer: false,
    }),
  );
  galRT.texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const prevRT = renderer.getRenderTarget();
  const prevAuto = renderer.autoClear;
  renderer.autoClear = false;
  const strips = 8;
  for (let i = 0; i < strips; i++) {
    const y0 = Math.floor((texH * i) / strips),
      y1 = Math.floor((texH * (i + 1)) / strips);
    galRT.scissor.set(0, y0, texW, y1 - y0);
    galRT.scissorTest = true;
    galRT.texture.generateMipmaps = i === strips - 1;
    renderer.setRenderTarget(galRT);
    renderer.render(bakeScene, flatCam);
  }
  galRT.scissorTest = false;
  // 低解析度讀回來，照銀河的亮度撒「解析得出來的星」
  const mapW = 512,
    mapH = 192;
  const mapRT = new THREE.WebGLRenderTarget(mapW, mapH, { type: THREE.UnsignedByteType, depthBuffer: false });
  renderer.setRenderTarget(mapRT);
  renderer.render(bakeScene, flatCam);
  const px = new Uint8Array(mapW * mapH * 4);
  renderer.readRenderTargetPixels(mapRT, 0, 0, mapW, mapH, px);
  mapRT.dispose();
  renderer.setRenderTarget(prevRT);
  renderer.autoClear = prevAuto;

  // ---- 背景 ----
  const bgScale = 0.4 + 0.3 * q; // 雲海本來就軟，算低一點的解析度再放大
  const bgRT = keep(
    new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }),
  );
  const bgUniforms = {
    uCamWorld: { value: new THREE.Matrix4() },
    uProjInv: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uNoise: { value: noiseTex },
    uHMean: { value: hMean },
    uNight: { value: 0 },
    uGal: { value: galRT.texture },
    uBasis: { value: basis },
    uRho: { value: rho },
    uW: { value: bandW },
    uA0: { value: A0 },
    uA1: { value: A1 },
    uGalScale: { value: SCALE },
    uSun: { value: sunDir },
    cZen: { value: pal.zenith },
    cDusk: { value: pal.dusk },
    cPeach: { value: pal.peach },
    cGold: { value: pal.gold },
    cSun: { value: pal.sun },
    ...Object.fromEntries(Object.entries(LAB).map(([k, v]) => [k, { value: new THREE.Vector3(...v) }])),
  };
  const bgMat = keep(
    new THREE.ShaderMaterial({
      vertexShader: BG_VERT,
      fragmentShader: BG_FRAG,
      uniforms: bgUniforms,
      defines: { STEPS: Math.round(26 + 18 * q), QUALITY_HI: hi ? 1 : 0 },
      depthTest: false,
      depthWrite: false,
    }),
  );
  const bgGeo = keep(new THREE.PlaneGeometry(2, 2));
  const bgQuad = new THREE.Mesh(bgGeo, bgMat);
  bgQuad.frustumCulled = false;
  const bgScene = new THREE.Scene();
  bgScene.add(bgQuad);
  scene.background = bgRT.texture;

  // ---- 星 ----
  const rand = mulberry32(20261129);
  const starMat = keep(
    new THREE.ShaderMaterial({
      vertexShader: STAR_VERT,
      fragmentShader: STAR_FRAG,
      uniforms: { uPR: { value: renderer.getPixelRatio() }, uNight: { value: 0 }, uSun: { value: sunDir } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  type S = { d: THREE.Vector3; s: number; c: number[] };
  const buildPoints = (list: S[], radius: number) => {
    const n = list.length;
    const pos = new Float32Array(n * 3),
      c3 = new Float32Array(n * 3),
      shp = new Float32Array(n * 3);
    list.forEach((s, i) => {
      pos[i * 3] = s.d.x * radius;
      pos[i * 3 + 1] = s.d.y * radius;
      pos[i * 3 + 2] = s.d.z * radius;
      const sp = spriteFor(s.s);
      c3[i * 3] = s.c[0] * sp.peak;
      c3[i * 3 + 1] = s.c[1] * sp.peak;
      c3[i * 3 + 2] = s.c[2] * sp.peak;
      shp[i * 3] = sp.radius;
      shp[i * 3 + 1] = sp.core;
      shp[i * 3 + 2] = sp.halo;
    });
    const g = keep(new THREE.BufferGeometry());
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aColor", new THREE.BufferAttribute(c3, 3));
    g.setAttribute("aShape", new THREE.BufferAttribute(shp, 3));
    const pts = new THREE.Points(g, starMat);
    pts.frustumCulled = false;
    return pts;
  };
  const toWorld = (lx: number, ly: number, lz: number, out: THREE.Vector3) => out.set(0, 0, 0).addScaledVector(X, lx).addScaledVector(Y, ly).addScaledVector(Z, lz);
  const bandOf = (d: THREE.Vector3) => Math.acos(Math.max(-1, Math.min(1, d.dot(Y)))) - rho;
  const sampleMag = (mB: number, mF: number, k: number) => {
    const u = rand();
    const span = 1 - Math.pow(10, -k * (mF - mB));
    return mF + Math.log10(1 - u * span) / k;
  };
  const intensity = (m: number) => 0.2 * Math.pow(10, -0.4 * (m - 6));
  const field: S[] = [];
  const nField = Math.round(14000 * q);
  while (field.length < nField) {
    const u = rand() * 2 - 1,
      a = rand() * Math.PI * 2,
      r = Math.sqrt(1 - u * u);
    const d = new THREE.Vector3(r * Math.cos(a), u, r * Math.sin(a));
    const b = bandOf(d) / DEG;
    if (rand() > 0.28 + 0.72 * Math.exp(-((b / 20) ** 2))) continue;
    field.push({ d, s: intensity(sampleMag(0.2, 8.3, 0.36)), c: starColor(rand, 0.8) });
  }
  const rowW = new Float64Array(mapH);
  for (let j = 0; j < mapH; j++) {
    const t0 = rho + bandW * Math.tan(A0 + ((A1 - A0) * j) / mapH);
    const t1 = rho + bandW * Math.tan(A0 + ((A1 - A0) * (j + 1)) / mapH);
    rowW[j] = Math.max(0, Math.sin(0.5 * (t0 + t1))) * Math.abs(t1 - t0);
  }
  const cdf = new Float64Array(mapW * mapH);
  const bandCol = new Float32Array(mapW * mapH * 3);
  let acc = 0;
  for (let j = 0; j < mapH; j++)
    for (let i = 0; i < mapW; i++) {
      const k = j * mapW + i;
      const r = srgbToLin(px[k * 4] / 255) * SCALE,
        g = srgbToLin(px[k * 4 + 1] / 255) * SCALE,
        b = srgbToLin(px[k * 4 + 2] / 255) * SCALE;
      const mx = Math.max(r, g, b, 1e-6);
      bandCol[k * 3] = r / mx;
      bandCol[k * 3 + 1] = g / mx;
      bandCol[k * 3 + 2] = b / mx;
      acc += Math.pow(0.25 * r + 0.6 * g + 0.15 * b, 1.25) * rowW[j];
      cdf[k] = acc;
    }
  const pickTexel = () => {
    const x = rand() * acc;
    let lo = 0,
      hi2 = cdf.length - 1;
    while (lo < hi2) {
      const mid = (lo + hi2) >> 1;
      if (cdf[mid] < x) lo = mid + 1;
      else hi2 = mid;
    }
    return lo;
  };
  const texelDir = (k: number, out: THREE.Vector3) => {
    const i = k % mapW,
      j = (k / mapW) | 0;
    const u = (i + rand()) / mapW,
      v = (j + rand()) / mapH;
    const phi = (u - 0.5) * Math.PI * 2;
    const th = rho + bandW * Math.tan(A0 + (A1 - A0) * v);
    return toWorld(Math.sin(th) * Math.cos(phi), Math.cos(th), Math.sin(th) * Math.sin(phi), out);
  };
  const grain: S[] = [];
  const nGrain = Math.round(110000 * q);
  for (let n = 0; n < nGrain; n++) {
    const k = pickTexel();
    const d = texelDir(k, new THREE.Vector3());
    const sc = starColor(rand, 0.7);
    grain.push({ d, s: intensity(sampleMag(5.5, 10.0, 0.34)) * 0.9, c: [0, 1, 2].map((i) => 0.45 * bandCol[k * 3 + i] + 0.55 * sc[i]) });
  }
  for (let cI = 0; cI < 7; cI++) {
    const center = texelDir(pickTexel(), new THREE.Vector3());
    const radius = (0.25 + rand() * 0.5) * DEG;
    const count = 25 + Math.floor(rand() * 60);
    const t1 = new THREE.Vector3().crossVectors(center, Math.abs(center.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize();
    const t2 = new THREE.Vector3().crossVectors(center, t1);
    for (let s = 0; s < count; s++) {
      const rr = radius * Math.sqrt(-Math.log(1 - rand() * 0.95)) * 0.6,
        aa = rand() * Math.PI * 2;
      const d = center.clone().addScaledVector(t1, Math.cos(aa) * rr).addScaledVector(t2, Math.sin(aa) * rr).normalize();
      grain.push({ d, s: intensity(sampleMag(4.0, 9.5, 0.33)), c: starColor(rand, 0.6) });
    }
  }
  const skyGroup = new THREE.Group();
  const fieldPts = buildPoints(field, 4000),
    grainPts = buildPoints(grain, 4050);
  fieldPts.renderOrder = -90;
  grainPts.renderOrder = -91;
  skyGroup.add(grainPts, fieldPts);
  scene.add(skyGroup);

  // ---- 光：黃昏是太陽（暖），越高越換成銀河的冷光；雲海從底下反暖光上來 ----
  const sunLight = new THREE.DirectionalLight(new THREE.Color("#ffc98e"), 2.6);
  const sunTarget = new THREE.Object3D();
  sunLight.target = sunTarget;
  const galLight = new THREE.DirectionalLight(0xcfdcff, 0);
  const galTarget = new THREE.Object3D();
  galLight.target = galTarget;
  const hemi = new THREE.HemisphereLight(new THREE.Color("#6d82b8"), new THREE.Color("#f0b58a"), 2.2);
  scene.add(sunLight, sunTarget, galLight, galTarget, hemi);
  const fog = new THREE.FogExp2(new THREE.Color("#c98d6a"), 0.00016);
  scene.fog = fog;
  const hot = fromOklab(...LAB.kHot);
  const tmpV = new THREE.Vector3();
  const night = new THREE.Color(0.012, 0.016, 0.034);
  const hazeAt = (dirX: number, dirZ: number, out: THREE.Color) => {
    const l = Math.hypot(dirX, dirZ) || 1;
    const sl = Math.hypot(sunDir.x, sunDir.z);
    const az = ((dirX / l) * (sunDir.x / sl) + (dirZ / l) * (sunDir.z / sl)) * 0.5 + 0.5;
    const azs = az * az,
      wI = 0.55 + 0.45 * Math.pow(az, 1.5);
    const sm = (e0: number, e1: number, x: number) => {
      const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
      return t * t * (3 - 2 * t);
    };
    const f = sm(0.15, 0.85, az),
      gw = 0.35 + 0.65 * az;
    const lab = [0, 1, 2].map((i) => {
      const peachS = (LAB.kRose[i] + (LAB.kPeach[i] - LAB.kRose[i]) * f) * wI;
      const goldS = peachS + (LAB.kHot[i] * wI - peachS) * azs;
      return peachS + (goldS - peachS) * gw;
    });
    const c = fromOklab(lab[0], lab[1], lab[2]);
    const mu = Math.max(0, (dirX / l) * sunDir.x + (dirZ / l) * sunDir.z);
    const glow = 0.035 * mu ** 10 + 0.2 * mu ** 60;
    return out.setRGB(c[0] + hot[0] * glow, c[1] + hot[1] * glow, c[2] + hot[2] * glow);
  };

  let cssW = 1,
    cssH = 1;
  const resize = (w: number, h: number) => {
    cssW = Math.max(1, w);
    cssH = Math.max(1, h);
    bgRT.setSize(Math.max(2, Math.round(cssW * bgScale)), Math.max(2, Math.round(cssH * bgScale)));
  };
  {
    const s = new THREE.Vector2();
    renderer.getSize(s);
    resize(s.x, s.y);
  }

  return {
    sun: sunDir,
    heightAt,
    resize,
    update(camera, t, nightK) {
      camera.updateMatrixWorld();
      bgUniforms.uCamWorld.value.copy(camera.matrixWorld);
      bgUniforms.uProjInv.value.copy(camera.projectionMatrixInverse);
      camera.getWorldPosition(bgUniforms.uCamPos.value);
      bgUniforms.uTime.value = t;
      bgUniforms.uNight.value = nightK;
      starMat.uniforms.uNight.value = nightK;
      starMat.uniforms.uPR.value = renderer.getPixelRatio();
      skyGroup.position.copy(bgUniforms.uCamPos.value);
      const cp = bgUniforms.uCamPos.value;
      sunTarget.position.copy(cp);
      sunLight.position.copy(cp).addScaledVector(sunDir, 1000);
      sunLight.intensity = 2.6 * (1 - 0.6 * nightK);
      galTarget.position.copy(cp);
      galLight.position.copy(cp).addScaledVector(C, 1000);
      galLight.intensity = 1.6 * nightK;
      hemi.intensity = 2.2 - 1.0 * nightK;
      camera.getWorldDirection(tmpV);
      hazeAt(tmpV.x, tmpV.z, fog.color).multiplyScalar(1 - 0.6 * nightK).lerp(night, nightK * 0.5);
      const prevRT2 = renderer.getRenderTarget();
      const prevAuto2 = renderer.autoClear;
      renderer.autoClear = true;
      renderer.setRenderTarget(bgRT);
      renderer.render(bgScene, flatCam);
      renderer.setRenderTarget(prevRT2);
      renderer.autoClear = prevAuto2;
    },
    dispose() {
      scene.remove(skyGroup, sunLight, sunTarget, galLight, galTarget, hemi);
      if (scene.background === bgRT.texture) scene.background = null;
      if (scene.fog === fog) scene.fog = null;
      for (const d of dispose) d.dispose();
      sunLight.dispose();
      galLight.dispose();
      hemi.dispose();
    },
  };
}
