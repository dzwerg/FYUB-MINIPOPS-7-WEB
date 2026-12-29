export function engine(module, rate = 44100) {
  const e = new WebAssembly.Instance(module, {
    wasi_snapshot_preview1: { random_get: () => 1 },
  }).exports;
  e._initialize();
  e.init(rate);
  const q = (n) => Math.round(n * 65536);
  let last = "",
    pcm;
  function set(s, running = false, solo = -1) {
    e.panel(s.external ? 0 : s.bpm, q(s.volume), q(s.balance), q(s.accent));
    s.voices.forEach(([g, p, t, d, f, h, r], i) =>
      e.voice(
        i,
        q(solo < 0 || solo === i ? g : 0),
        q(p),
        q(t),
        q(d),
        f,
        h,
        q(r),
      ),
    );
    const key = JSON.stringify([s.patterns, s.bank, s.mask, running]);
    if (key !== last) {
      last = key;
      s.patterns.forEach(({ notes, sig }, i) => {
        new Uint16Array(e.memory.buffer, e.buffer(), 64).set(notes);
        e.load(i, sig);
      });
      return e.selectBeat(s.bank, s.mask, running);
    }
  }
  function render(n) {
    const ptr = e.render(n);
    if (!pcm || pcm.buffer !== e.memory.buffer)
      pcm = new Int16Array(e.memory.buffer, ptr, 8192);
    return pcm;
  }
  return { e, set, render };
}
