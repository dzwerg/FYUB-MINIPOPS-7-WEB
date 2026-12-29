import { engine } from "./engine.js";
import { drums } from "./data.js";
export function download(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data]));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const str = (s) => Array.from(s, (c) => c.charCodeAt(0));
const le = (n, k = 4) =>
  Array.from({ length: k }, (_, i) => (n >>> (8 * i)) & 255);
const be = (n, k) => le(n, k).reverse();
export function wav(chunks, rate) {
  const n = chunks.reduce((a, x) => a + x.byteLength, 0);
  return new Blob(
    [
      new Uint8Array([
        ...str("RIFF"),
        ...le(n + 36),
        ...str("WAVEfmt "),
        ...le(16),
        1,
        0,
        2,
        0,
        ...le(rate),
        ...le(rate * 4),
        4,
        0,
        16,
        0,
        ...str("data"),
        ...le(n),
      ]),
      ...chunks,
    ],
    { type: "audio/wav" },
  );
}
// Uncompressed ZIP, CRC-32 per entry
async function zip(files) {
  const parts = [],
    dir = [];
  let offset = 0;
  for (const [name, file] of files) {
    const bytes = new Uint8Array(await file.arrayBuffer()),
      path = [...new TextEncoder().encode(name)];
    let crc = -1;
    for (const b of bytes) {
      crc ^= b;
      for (let j = 0; j < 8; j++)
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const meta = [
      20,
      0,
      0,
      8,
      0,
      0,
      0,
      0,
      33,
      0,
      ...le(~crc),
      ...le(bytes.length),
      ...le(bytes.length),
      ...le(path.length, 2),
      0,
      0,
    ];
    const header = new Uint8Array([80, 75, 3, 4, ...meta, ...path]);
    parts.push(header, file);
    dir.push(
      80,
      75,
      1,
      2,
      20,
      0,
      ...meta,
      ...le(0),
      ...le(0),
      0,
      0,
      ...le(offset),
      ...path,
    );
    offset += header.length + bytes.length;
  }
  return new Blob([
    ...parts,
    new Uint8Array([
      ...dir,
      80,
      75,
      5,
      6,
      ...le(0),
      ...le(files.length, 2),
      ...le(files.length, 2),
      ...le(dir.length),
      ...le(offset),
      0,
      0,
    ]),
  ]);
}
function sequence(dsp, s, run, solo) {
  const steps = dsp.set({ ...s, external: false }, run, solo);
  const grid = Array.from({ length: 64 }, (_, i) => dsp.e.note(i)).filter(
    (n) => n >= 0,
  );
  return { steps, grid };
}
export async function renderFile(module, s, kind) {
  const rate = 44100,
    files = [],
    kit = kind === "Kit";
  for (let i = kind === "Loop" ? -1 : 0; i < 15; i++) {
    const dsp = engine(module, rate),
      { steps, grid } = sequence(dsp, s, !kit, i);
    const frames = kit
      ? rate * 3
      : Math.round((grid.length * rate * 60) / s.bpm / steps);
    if (kit) dsp.e.hit(i, 127);
    const chunks = [];
    function pull(count, save) {
      while (count > 0) {
        const n = Math.min(count, 4096);
        const pcm = dsp.render(n);
        if (save) chunks.push(pcm.slice(0, n * 2));
        count -= n;
      }
    }
    if (!kit) pull(frames, false);
    if (kit && i === 13) {
      pull(rate / 2, true);
      dsp.e.hit(i, 0);
      pull(frames - rate / 2, true);
    } else pull(frames, true);
    const file = wav(chunks, rate);
    if (i === -1) return file;
    files.push([drums[i] + ".wav", file]);
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return zip(files);
}
export const notes = [
  36, 38, 40, 60, 61, 64, 56, 75, 42, 37, 49, 57, 54, 73, 58,
];
function vlq(v) {
  const a = [v & 127];
  while ((v >>= 7)) a.unshift((v & 127) | 128);
  return a;
}
export function midiFile(module, s) {
  const { steps, grid } = sequence(engine(module), s, false, -1),
    dur = 480 / steps;
  const t = [0, 255, 81, 3, ...be(Math.round(60000000 / s.bpm), 3)];
  let last = 0;
  function event(time, ...bytes) {
    t.push(...vlq(time - last), ...bytes);
    last = time;
  }
  grid.forEach((v, j) => {
    const hits = notes.filter((_, i) => (v >> i) & 1);
    for (const n of hits) event(j * dur, 153, n, v & 32768 ? 127 : 96);
    for (const n of hits) event((j + 1) * dur, 137, n, 0);
  });
  event(grid.length * dur, 255, 47, 0);
  return new Uint8Array([
    ...str("MThd"),
    ...be(6),
    0,
    0,
    0,
    1,
    1,
    224,
    ...str("MTrk"),
    ...be(t.length),
    ...t,
  ]);
}
export function readMidi(bytes, e, sig) {
  let pos = 0,
    bpm;
  function read(n) {
    if (pos + n > bytes.length) throw Error("MIDI truncated");
    let x = 0;
    while (n--) x = x * 256 + bytes[pos++];
    return x;
  }
  function delta() {
    let n = 0;
    for (let i = 0; i < 4; i++) {
      const b = read(1);
      n = n * 128 + (b & 127);
      if (b < 128) return n;
    }
    throw Error("MIDI delta");
  }
  if (read(4) !== 0x4d546864 || read(4) !== 6 || read(2) > 1)
    throw Error("MIDI format 0/1 required");
  const tracks = read(2),
    ppq = read(2);
  if (!ppq || ppq >= 32768) throw Error("PPQ required");
  const cols = Array.from({ length: 64 }, (_, j) => j).filter((j) =>
    e.enabled(sig, j),
  );
  const pattern = Array(64).fill(0);
  for (let t = 0; t < tracks; t++) {
    if (read(4) !== 0x4d54726b) throw Error("MIDI track");
    const end = read(4) + pos;
    let time = 0,
      status;
    while (pos < end) {
      time += delta();
      if (bytes[pos] >= 128) status = read(1);
      if (status === 255) {
        const type = read(1),
          len = delta();
        if (type === 81 && len === 3) bpm ??= Math.round(60000000 / read(3));
        else pos += len;
      } else if (status === 240 || status === 247) {
        const len = delta();
        pos += len;
      } else if (status >= 128 && status < 240) {
        const cmd = status >> 4,
          n = read(1),
          vel = cmd === 12 || cmd === 13 ? 0 : read(1);
        const j =
          cols[Math.round((time * ([1, 3, 4].includes(sig) ? 6 : 8)) / ppq)];
        const i = notes.indexOf(n === 35 ? 36 : n === 46 ? 42 : n);
        if (cmd === 9 && vel && i >= 0 && j !== undefined)
          pattern[j] |= (1 << i) | (vel > 110 ? 32768 : 0);
      } else throw Error("MIDI event");
    }
    if (pos !== end || end > bytes.length) throw Error("MIDI length");
  }
  return { pattern, bpm };
}
