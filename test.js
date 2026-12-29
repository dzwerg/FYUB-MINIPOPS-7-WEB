import fs from "node:fs";
import assert from "node:assert/strict";
import { engine } from "./engine.js";
import { defaults, factory } from "./data.js";
import { readMidi, midiFile, renderFile } from "./files.js";
const mod = new WebAssembly.Module(fs.readFileSync("pops.wasm"));
const d = engine(mod),
  e = d.e,
  s = { ...defaults(), patterns: factory(e), bpm: 120 };
assert.equal(new Set(s.patterns.map((p) => JSON.stringify(p.notes))).size, 20);
for (const bank of [0, 1])
  for (let mask = 1; mask < 1024; mask++) {
    const active = s.patterns
      .slice(bank * 10, bank * 10 + 10)
      .filter((_, j) => (mask >> j) & 1);
    d.set({ ...s, bank, mask });
    for (let i = 0; i < 64; i++) {
      const expected = active.every((p) => e.enabled(p.sig, i))
        ? active.reduce((a, p) => a | p.notes[i], 0)
        : -1;
      assert.equal(e.note(i), expected);
    }
  }
for (let sig = 0; sig < 6; sig++) {
  let x = { ...s, patterns: s.patterns.map((p) => ({ ...p, sig })) };
  d.set(x);
  const result = readMidi(midiFile(mod, x), e, sig);
  assert.equal(result.bpm, 120);
  assert.deepEqual(
    result.pattern,
    Array.from({ length: 64 }, (_, i) => Math.max(0, e.note(i))),
  );
}
for (let i = 0; i < 15; i++) {
  const voice = engine(mod);
  voice.set(s);
  voice.e.hit(i, 127);
  assert(voice.render(4096).some(Boolean), "silent " + i);
}
const timing = engine(mod);
timing.set(s, true);
for (let i = 0; i < 64; i++) {
  timing.render(100);
  assert.equal(timing.e.head(), i);
  timing.render(
    Math.floor(((i + 1) * 44100) / 16) - Math.floor((i * 44100) / 16) - 100,
  );
}
const ext = engine(mod);
ext.set({ ...s, external: true }, true);
for (let i = 0; i < 64; i++) {
  ext.e.tick();
  ext.render(4096);
  assert.equal(ext.e.head(), i);
}
for (const k of ["Loop", "Kit", "Stems"]) {
  const f = await renderFile(mod, { ...s, mask: 3 }, k);
  if (k === "Loop") assert.equal(f.size, 44100 * 4 * 4 + 44);
  assert(f.size > 100000);
}
console.log("PASS 2046 selections, MIDI × 6, 15 voices, clocks, renders");
