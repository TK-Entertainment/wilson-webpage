// 抽牌頁的配樂：吟唱和樂器分兩軌一起循環（scripts/tarot-music 編的，來源見 public/sounds/tarot/CREDITS.txt）
// 平常吟唱在遠處，按住牌的時候慢慢靠近
const LOOP = 56;
const PAD = 0.2; // 檔案頭尾都多包了一點，從哪裡繞都接得起來
const VOLUME = 0.75;

type Player = { ac: AudioContext; out: GainNode; voice: GainNode; tone: BiquadFilterNode; ready: Promise<void> };
let player: Player | null = null;
let on = false;

const load = async (ac: AudioContext, f: string) => {
  const r = await fetch(`/sounds/tarot/${f}.mp3`);
  if (!r.ok) throw new Error(`${f} ${r.status}`);
  return ac.decodeAudioData(await r.arrayBuffer());
};

function make(): Player {
  const ac = new AudioContext();
  const out = ac.createGain();
  out.gain.value = 0;
  out.connect(ac.destination);
  const tone = ac.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2600;
  const voice = ac.createGain();
  voice.gain.value = 0.55;
  tone.connect(voice).connect(out);
  const ready = Promise.all([load(ac, "voice"), load(ac, "band")]).then(([v, b]) => {
    const at = ac.currentTime + 0.05;
    for (const [buffer, to] of [[v, tone], [b, out]] as const) {
      const s = ac.createBufferSource();
      s.buffer = buffer;
      s.loop = true;
      s.loopStart = PAD;
      s.loopEnd = PAD + LOOP;
      s.connect(to);
      s.start(at, PAD);
    }
  });
  return { ac, out, voice, tone, ready };
}

// 要在手指按下的當下呼叫，iPhone 才會准。回傳有沒有真的開始播
export async function playMusic() {
  on = true;
  const p = (player ??= make());
  void p.ac.resume().catch(() => {});
  try {
    await p.ready;
  } catch {
    // 沒載到就當作沒開，下次按再試
    if (player === p) player = null;
    void p.ac.close().catch(() => {});
    return (on = false);
  }
  if (on && player === p) p.out.gain.setTargetAtTime(VOLUME, p.ac.currentTime, 1.4);
  return on && p.ac.state === "running";
}

export function muteMusic() {
  on = false;
  player?.out.gain.setTargetAtTime(0, player.ac.currentTime, 0.35);
}

export const musicOn = () => on;

export function comeCloser(yes: boolean) {
  if (!player) return;
  const t = player.ac.currentTime;
  player.voice.gain.setTargetAtTime(yes ? 1.25 : 0.55, t, yes ? 0.45 : 1.6);
  player.tone.frequency.setTargetAtTime(yes ? 12000 : 2600, t, yes ? 0.45 : 1.6);
}

// 切到別的分頁就先停
export function hideMusic(hidden: boolean) {
  if (player && on) void (hidden ? player.ac.suspend() : player.ac.resume()).catch(() => {});
}

// 離開這一頁：淡出再關掉
export function endMusic() {
  const p = player;
  player = null;
  on = false;
  if (!p) return;
  p.out.gain.setTargetAtTime(0, p.ac.currentTime, 0.4);
  window.setTimeout(() => void p.ac.close().catch(() => {}), 2500);
}
