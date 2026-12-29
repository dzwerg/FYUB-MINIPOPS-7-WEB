export const drums =
  "Bass|Snare 1|Snare 2|Bongo Hi|Bongo Lo|Conga|Cowbell|Claves|Hi-Hat|Rimshot|Cymbal 1|Cymbal 2|Tambourine|Güiro|Quijada".split(
    "|",
  );
export const keys = "ASDFGHJKLQWERTY",
  meters = ["4/4", "2/4", "3/4", "5/4 T", "6/8 T", "7/4"];
export const names =
  "Orbit Velvet Strut Mirage Tropic Metro Sway Rumba Dust Waltz Pulsar Nightfall Stroll Breeze Safari Signal Shuffle Havana Copper Drift".split(
    " ",
  );
// Each hex digit places a hit on one sixteenth of a bar.
const scores = [
  ["08a", "4c", "02468ace", "37bf", "059d"],
  ["07a", "4ce", "268ae", "36b", "28"],
  ["038b", "4cd", "02368abe", "57f", "06c"],
  ["069", "3b", "246ace", "18d", "47b"],
  ["058b", "4c", "26ae", "37af", "069"],
  ["048c", "4c", "26ae", "17bd", "08"],
  ["069", "39", "02468a", "25a", "06", 4],
  ["079c", "3b", "068e", "25ad", "47c"],
  ["02b", "6c", "0468ce", "39f", "16b"],
  ["06", "48", "02468a", "37b", "04", 2],
  ["048ac", "4ce", "01246789acef", "25b", "06c"],
  ["08d", "4b", "0268ae", "39c", "05b"],
  ["058", "39", "025689", "17b", "06", 1],
  ["038a", "5c", "028a", "47e", "29"],
  ["07b", "49d", "2468ace", "35af", "069c"],
  ["028c", "6e", "048c", "39b", "27d"],
  ["059", "38", "0235689b", "47a", "03", 4],
  ["06ac", "3b", "246ae", "058d", "37a"],
  ["048", "26a", "13579bd", "37b", "06a", 5],
  ["069", "48", "02468a", "159", "37", 2],
];
export function factory(e) {
  return scores.map(([bass, sn, hat, perc, extra, sig = 0], i) => {
    let n = 0;
    const notes = Array.from({ length: 64 }, (_, j) => {
      if (!e.enabled(sig, j)) return 0;
      const k = n++,
        len = [1, 4, 2].includes(sig) ? 12 : sig === 5 ? 14 : 16;
      if (k % 2) return 0;
      const x = ((k / 2) % len).toString(16);
      let bits = x === "0" ? 32768 : 0;
      [bass, sn, hat, perc, extra].forEach((line, a) => {
        if (line.includes(x))
          bits |=
            1 <<
            [0, 1 + (i % 2), 8, [5, 9, 3, 7, 4, 6][i % 6], 12 + (i % 3)][a];
      });
      if (k === len * 2) bits |= 1 << (10 + (i % 2));
      return bits;
    });
    return { sig, notes };
  });
}
export const ranges = [
  ["Volume", 0, 2],
  ["Pan", 0, 1],
  ["Tune", 0.5, 2],
  ["Decay", 0.2, 5],
  ["Cutoff", 1000, 15000],
  ["Highpass", 1400, 5500],
  ["Reverb send", 0, 1],
];
export function defaults() {
  return {
    volume: 1.4,
    balance: 0.5,
    bpm: 112,
    accent: 1.2,
    mask: 1,
    bank: 0,
    jmj: false,
    external: false,
    voices: drums.map((_, i) => [
      i >= 12 ? 0.55 : 1,
      0.5,
      1,
      i === 13 ? 0 : 1,
      { 1: 3626, 2: 2400, 8: 10000 }[i] || 0,
      { 10: 1800, 11: 1400 }[i] || 0,
      0.07,
    ]),
  };
}
