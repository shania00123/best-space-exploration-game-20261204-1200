// Small generated sounds: a scan that answers, a discovery that lands, and a hull warning.
// No audio files, no network — WebAudio oscillators only, started on the first user gesture.
export function createAudio() {
  let context = null;
  function ensure() {
    if (context) return context;
    try {
      context = new window.AudioContext();
    } catch {
      context = null;
    }
    return context;
  }
  function tone(freq, seconds, type = 'sine', gainValue = 0.05, delay = 0) {
    const ctx = ensure();
    if (!ctx) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds);
  }
  function playScan() {
    tone(660, 0.12, 'sine', 0.04);
    tone(990, 0.16, 'sine', 0.035, 0.09);
  }
  function playDiscovery() {
    tone(523, 0.14, 'triangle', 0.05);
    tone(784, 0.18, 'triangle', 0.05, 0.1);
    tone(1046, 0.26, 'triangle', 0.045, 0.2);
  }
  function playHit() {
    tone(140, 0.18, 'sawtooth', 0.05);
  }
  function playClick() {
    tone(440, 0.06, 'square', 0.025);
  }
  return { playScan, playDiscovery, playHit, playClick };
}
