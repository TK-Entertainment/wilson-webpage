// 火車的聲音：真的錄音（JR 四國 121 系，見 public/sounds/rail/CREDITS.txt），一直循環，
// 開車慢慢淡入、停車淡出。預設關，按了才開。
import { clamp, smooth } from "./paint";
import { toOld } from "./stops";

const RIDE = "/sounds/rail/rail-ride-121-v2.mp3";
const LOOP = 15.26; // 檔案比一圈多 0.6 秒，從哪裡開始繞都接得起來

export async function loadRide(ac: BaseAudioContext, url = RIDE) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`ride ${r.status}`);
  return ac.decodeAudioData(await r.arrayBuffer());
}

export function wire(ac: BaseAudioContext, ride: AudioBuffer) {
  const src = ac.createBufferSource();
  src.buffer = ride;
  src.loop = true;
  src.loopStart = 0.2;
  src.loopEnd = 0.2 + LOOP;
  const tone = ac.createBiquadFilter();
  tone.type = "lowpass";
  tone.Q.value = 0.3;
  tone.frequency.value = 2400;
  const move = ac.createGain();
  move.gain.value = 0;
  const out = ac.createGain();
  out.gain.value = 0;
  src.connect(tone).connect(move).connect(out).connect(ac.destination);
  src.start(0, 0.2);

  // 廣播：一次只播一則，可以好幾段接著播
  let voice: AudioBufferSourceNode[] = [];
  const quiet = () => {
    voice.forEach((v) => v.stop());
    voice = [];
  };
  const say = (...list: AudioBuffer[]) => {
    quiet();
    let t = ac.currentTime + 0.02;
    voice = list.map((b) => {
      const v = ac.createBufferSource();
      v.buffer = b;
      v.connect(out);
      v.start(t);
      t += b.duration;
      return v;
    });
  };

  let s = 0;
  let last = ac.currentTime;
  return {
    say,
    volume: (v: number) => out.gain.setTargetAtTime(v, ac.currentTime, 0.2),
    // x＝車頭位置，speed＝每秒走多少單位
    frame(x: number, speed: number, t = ac.currentTime) {
      // 捲動忽快忽慢，聲音要像一列很重的車：起步 0.5 秒、停下 0.9 秒才跟上
      const want = clamp(Math.abs(speed) / 1500);
      const dt = clamp(t - last, 0, 0.1);
      last = t;
      s += (want - s) * (1 - Math.exp(-dt / (want > s ? 0.5 : 0.9)));
      const e = Math.sqrt(s);
      const o = toOld(x);
      const sea = smooth(9900, 10600, o) * (1 - smooth(13100, 13600, o));
      move.gain.setTargetAtTime(speed || s > 0.02 ? e * (1 - sea * 0.25) : 0, t, 0.12);
      src.playbackRate.setTargetAtTime(0.82 + e * 0.2, t, 0.25);
      tone.frequency.setTargetAtTime((2400 + e * 4600) * (1 - sea * 0.6), t, 0.2);
    },
    // 坐車離開這一頁：開著開著越來越遠
    away() {
      quiet();
      out.gain.setTargetAtTime(0, ac.currentTime + 1.2, 0.9);
    },
    // 畫面停掉（切走、捲過首頁）時沒有下一格可以淡出，直接收掉
    hush() {
      quiet();
      s = 0;
      move.gain.setTargetAtTime(0, ac.currentTime, 0.25);
    },
  };
}
export type RailSound = ReturnType<typeof wire> & { ac: AudioContext };
