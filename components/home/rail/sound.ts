// 火車的聲音：行駛的低鳴、馬達聲、車輪壓過鐵軌接縫的喀噠聲。全部跟著車速和車的位置走，停車就安靜。
// 用 Web Audio 即時做，不放音檔；預設關，按了才開。
import { clamp, smooth } from "./paint";

const JOINT = 300; // 接縫的間隔，剛好在每個橋墩上

export function makeRailSound(Ctx: typeof AudioContext = AudioContext) {
  const ac = new Ctx();
  return { ac, ...wire(ac) };
}

export function wire(ac: BaseAudioContext) {
  const out = ac.createGain();
  out.gain.value = 0;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16;
  // 進水裡時整個變悶
  const wet = ac.createBiquadFilter();
  wet.type = "lowpass";
  wet.frequency.value = 9000;
  out.connect(wet).connect(comp).connect(ac.destination);

  const len = ac.sampleRate * 4;
  const make = (brown: boolean) => {
    const b = ac.createBuffer(1, len, ac.sampleRate);
    const d = b.getChannelData(0);
    let v = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      v = brown ? (v + 0.02 * w) / 1.02 : w;
      d[i] = brown ? v * 3.4 : v;
    }
    // 頭尾接起來才不會每四秒「啵」一聲
    const f = 4000;
    for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[len - f + i] * (1 - i / f);
    return b;
  };
  const brown = make(true);
  const white = make(false);
  const loop = (b: AudioBuffer) => {
    const s = ac.createBufferSource();
    s.buffer = b;
    s.loop = true;
    s.loopEnd = (len - 4000) / ac.sampleRate;
    s.start();
    return s;
  };
  const gain = (v: number) => {
    const g = ac.createGain();
    g.gain.value = v;
    return g;
  };
  const filt = (type: BiquadFilterType, f: number, q = 0.7) => {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    return b;
  };
  // 行駛：低頻的車身震動＋輪軌的沙沙聲
  const rumble = gain(0);
  const rumbleF = filt("lowpass", 120);
  loop(brown).connect(rumbleF).connect(rumble).connect(out);
  const roll = gain(0);
  const rollF = filt("bandpass", 420, 0.6);
  loop(white).connect(rollF).connect(roll).connect(out);
  // 馬達：跟著速度升高
  const motor = gain(0);
  const motorF = filt("lowpass", 700);
  const oscs = [1, 2.01, 3.02].map((m, i) => {
    const o = ac.createOscillator();
    o.type = i ? "sine" : "triangle";
    const g = gain([0.6, 0.3, 0.12][i]);
    o.connect(g).connect(motorF);
    o.start();
    return { o, m };
  });
  motorF.connect(motor).connect(out);
  // 隧道的回音
  const echo = gain(0);
  const room = ac.createConvolver();
  const ir = ac.createBuffer(2, ac.sampleRate * 1.3, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / d.length) * 6.5);
  }
  room.buffer = ir;
  room.connect(filt("lowpass", 1600)).connect(echo).connect(out);
  const send = gain(1);
  send.connect(room);
  rumble.connect(send);
  roll.connect(send);

  // 一下撞擊：悶的「咚」＋鐵的「喀」
  const hit = (t: number, a: number) => {
    const s = ac.createBufferSource();
    s.buffer = white;
    const g = gain(0);
    const j = 0.92 + Math.random() * 0.16;
    const lo = filt("bandpass", 150 * j, 1.6);
    const hi = filt("bandpass", 1150 * j, 3.2);
    const gl = gain(5.2);
    const gh = gain(1.7);
    s.connect(lo).connect(gl).connect(g);
    s.connect(hi).connect(gh).connect(g);
    g.connect(out);
    g.connect(send);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(a, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.13);
    s.start(t, Math.random() * 3, 0.16);
  };

  let lastJoint = NaN;
  let nextOk = 0;
  const to = (p: AudioParam, v: number, k = 0.09) => p.setTargetAtTime(v, ac.currentTime, k);
  return {
    out,
    volume: (v: number) => to(out.gain, v, 0.15),
    // x＝車頭位置，speed＝每秒走多少單位
    frame(x: number, speed: number, t = ac.currentTime) {
      const s = clamp(Math.abs(speed) / 2600);
      const e = Math.sqrt(s);
      to(rumble.gain, e * 0.78);
      to(rumbleF.frequency, 80 + e * 190);
      to(roll.gain, s * 0.1 + e * 0.02);
      to(rollF.frequency, 260 + e * 900);
      to(motor.gain, e * (1 - s * 0.45) * 0.075);
      oscs.forEach(({ o, m }) => to(o.frequency, (58 + e * 250) * m, 0.12));
      const tunnel = Math.max(smooth(1200, 1700, x) * (1 - smooth(3500, 3900, x)), smooth(13300, 13700, x) * (1 - smooth(15900, 16300, x)), smooth(18800, 19300, x));
      to(echo.gain, 0.16 * tunnel);
      const sea = smooth(9900, 10600, x) * (1 - smooth(13100, 13600, x));
      to(wet.frequency, 9000 - 8250 * sea, 0.2);
      // 過接縫：前後兩個輪子，喀噠
      const j = Math.floor(x / JOINT);
      if (j !== lastJoint && !Number.isNaN(lastJoint) && t >= nextOk && s > 0.004) {
        const gap = clamp(0.2 - e * 0.13, 0.065, 0.2);
        const a = 0.3 + e * 0.5;
        hit(t + 0.005, a);
        hit(t + 0.005 + gap, a * 0.78);
        nextOk = t + gap * 2.5;
      }
      lastJoint = j;
    },
  };
}
