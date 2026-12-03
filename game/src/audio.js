// Lantern Row — tiny synthesized sounds, no audio files. WebAudio only.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    if (!enabled) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + (when || 0);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    get enabled() { return enabled; },
    toggle() { enabled = !enabled; return enabled; },
    click() { tone(660, 0.06, 'triangle', 0.08); },
    coin() { tone(988, 0.09, 'sine', 0.12); tone(1319, 0.14, 'sine', 0.10, 0.07); },
    build() { tone(180, 0.12, 'square', 0.08); tone(320, 0.16, 'triangle', 0.10, 0.08); },
    error() { tone(160, 0.18, 'sawtooth', 0.07); },
    angry() { tone(220, 0.2, 'sawtooth', 0.06); tone(180, 0.22, 'sawtooth', 0.06, 0.12); },
    dayEnd() { tone(523, 0.12, 'sine', 0.10); tone(659, 0.12, 'sine', 0.10, 0.1); tone(784, 0.22, 'sine', 0.10, 0.2); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'sine', 0.11, i * 0.13)); },
  };
}
