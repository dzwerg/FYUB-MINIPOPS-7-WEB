import { engine } from "./engine.js";
import {
  drums,
  keys,
  meters,
  names,
  factory,
  defaults,
  ranges,
} from "./data.js";
import {
  download,
  wav,
  renderFile,
  midiFile,
  readMidi,
  notes,
} from "./files.js";
const $ = (id) => document.getElementById(id),
  copy = structuredClone;
const module = await WebAssembly.compile(
  await (await fetch("pops.wasm")).arrayBuffer(),
);
const { e } = engine(module),
  original = factory(e);
let db = JSON.parse(localStorage.fyub7 || "null") || {
  cards: [],
  combos: [],
  learn: {},
};
let s = db.s || { ...defaults(), patterns: copy(original) },
  run = false,
  advanced = false,
  selected = 0,
  page = 0,
  edit = 0;
let ctx,
  node,
  ready,
  record = false,
  chunks = [],
  midiAccess,
  learn,
  clockTimer;
const dialog = document.querySelector("dialog"),
  article = document.querySelector("article");
const size = () => (innerWidth <= 650 ? 8 : 16);
const slot = () => 10 * s.bank + edit;
const current = () => s.patterns[slot()];
function button(root, label, fn, on = false) {
  const b = document.createElement("button");
  b.textContent = label;
  b.classList.toggle("on", !!on);
  b.onclick = fn;
  root.append(b);
  return b;
}
function options(el, labels, index) {
  el.replaceChildren(...labels.map((n, i) => new Option(n, i)));
  el.selectedIndex = index;
  return el;
}
function send(m) {
  node?.port.postMessage(m);
}
function sync() {
  db.s = s;
  send({ s, run });
  try {
    localStorage.fyub7 = JSON.stringify(db);
  } catch {
    $("status").textContent = "Storage full";
  }
}
function audio() {
  if (!ctx) {
    ctx = new AudioContext({ sampleRate: 44100 });
    ready = ctx.audioWorklet
      .addModule("worklet.js")
      .then(() => {
        node = new AudioWorkletNode(ctx, "pops", {
          processorOptions: module,
          outputChannelCount: [2],
        });
        node.port.onmessage = ({ data }) => {
          if (data === "done") {
            download("Recording.wav", wav(chunks, ctx.sampleRate));
            chunks = [];
          } else if (typeof data === "number") head(data);
          else chunks.push(data);
        };
        node.connect(ctx.destination);
        $("status").textContent = "● AUDIO ON";
        sync();
      })
      .catch((err) => {
        alert(err);
        throw err;
      });
  }
  if (ctx.state !== "running") ctx.resume();
  return ready;
}
for (const ev of ["pointerdown", "keydown"])
  window.addEventListener(ev, audio, true);
function head(n) {
  document
    .querySelectorAll(".here")
    .forEach((el) => el.classList.remove("here"));
  if (n >= 0)
    document
      .querySelectorAll(".c" + n)
      .forEach((el) => el.classList.add("here"));
  $("pulse").style.opacity = n >= 0 && n % 4 === 0 ? 1 : 0.25;
}
function play(v) {
  run = v;
  $("start").textContent = v ? "■ Stop" : "▶ Start";
  $("start").classList.toggle("on", v);
  if (!v) head(-1);
  sync();
  clockOut();
}
$("start").onclick = () => play(!run);
$("panic").onclick = () => {
  play(false);
  send({ reset: true, s, run });
  if (record) $("rec").click();
};
$("rec").onclick = async () => {
  await audio();
  record = !record;
  send({ rec: record });
  $("rec").classList.toggle("on", record);
  $("rec").textContent = record ? "■ WAV" : "● REC";
};
async function hit(i, v = 110) {
  await audio();
  send({ hit: [i, v] });
  if (v) {
    const el = $("pad" + i);
    el?.animate([{ background: "#ffc580" }, {}], { duration: 200 });
  }
}
function press(b, fn, up = () => {}) {
  b.onpointerdown = (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    b.setPointerCapture(ev.pointerId);
    fn();
  };
  b.onlostpointercapture = up;
  b.onclick = (ev) => {
    if (!ev.detail) {
      fn();
      setTimeout(up, 180);
    }
  };
  b.oncontextmenu = (ev) => ev.preventDefault();
}
window.onkeydown = (ev) => {
  if (
    dialog.open ||
    ev.ctrlKey ||
    ev.metaKey ||
    ev.altKey ||
    ev.target.matches("select,input[type=text]")
  )
    return;
  if (ev.code === "Space") {
    ev.preventDefault();
    if (!ev.repeat) play(!run);
    return;
  }
  const i = keys.indexOf(ev.key.toUpperCase());
  if (!ev.repeat && i >= 0) hit(i);
  if (!ev.repeat && /^Digit[0-9]$/.test(ev.code))
    choose((Number(ev.code.slice(-1)) + 9) % 10);
};
window.onkeyup = (ev) => {
  if (ev.key.toUpperCase() === "T") hit(13, 0);
};
const panel = [
  ["Tempo", "bpm", 1, 240],
  ["Balance", "balance", 0, 1],
  ["Master", "volume", 0, 4],
  ["Quijada", 14, 0, 2],
  ["Güiro", 13, 0, 2],
  ["Tambourine", 12, 0, 2],
];
function param(label, obj, key, min, max, dial = false) {
  const el = document.createElement("label");
  el.className = dial ? "dial" : "";
  el.innerHTML =
    label +
    '<div class="' +
    (dial ? "ring" : "") +
    '">' +
    (dial ? '<div class="knob"></div>' : "") +
    '<input aria-label="' +
    label +
    '" type="range"></div><output></output>';
  const input = el.querySelector("input");
  Object.assign(input, {
    min,
    max,
    step: max > 10 ? 1 : 0.01,
    value: obj[key],
  });
  function paint() {
    el.lastChild.textContent = input.value;
    if (dial)
      el.querySelector(".knob").style.transform =
        "rotate(" + (-135 + (270 * (input.value - min)) / (max - min)) + "deg)";
    $("tempo").textContent = s.bpm;
  }
  paint();
  input.oninput = () => {
    obj[key] = +input.value;
    paint();
    sync();
    if (advanced) {
      if (dial) grid();
      else knobs();
    }
    if (key === "bpm") clockOut(false);
  };
  if (dial) {
    input.onpointerdown = (ev) => {
      ev.preventDefault();
      input.setPointerCapture(ev.pointerId);
      const { clientX: x, clientY: y } = ev,
        start = +input.value;
      input.onpointermove = (m) => {
        input.value =
          start + ((y - m.clientY + m.clientX - x) * (max - min)) / 180;
        input.oninput();
      };
    };
    input.onlostpointercapture = () => (input.onpointermove = null);
    input.onwheel = (ev) => {
      ev.preventDefault();
      input.value = +input.value - Math.sign(ev.deltaY) * input.step;
      input.oninput();
    };
  }
  return el;
}
function knobs() {
  $("knobs").replaceChildren(
    ...panel.map(([l, k, a, b]) =>
      typeof k === "number"
        ? param(l, s.voices[k], 0, a, b, true)
        : param(l, s, k, a, b, true),
    ),
  );
}
function choose(i) {
  edit = i;
  s.mask = s.jmj ? s.mask ^ (1 << i) : 1 << i;
  lights();
  grid();
  sync();
}
function lights() {
  [...$("buttons").children].forEach((el, i) => {
    el.classList.toggle("on", !!((s.mask >> i) & 1));
    el.setAttribute("aria-pressed", !!((s.mask >> i) & 1));
    el.innerHTML =
      "<span>" +
      "AB"[s.bank] +
      (i + 1) +
      "</span>" +
      (s.custom ? "Slot " + (i + 1) : names[i + s.bank * 10]);
  });
  $("a").classList.toggle("on", !s.bank);
  $("b").classList.toggle("on", !!s.bank);
  $("mode").textContent = s.jmj ? "● JMJ MODE" : "○ NORMAL";
  $("mode").classList.toggle("on", s.jmj);
}
for (let i = 0; i < 10; i++) press(button($("buttons"), ""), () => choose(i));
["a", "b"].forEach(
  (id, i) =>
    ($(id).onclick = () => {
      s.bank = i;
      refresh();
    }),
);
$("mode").onclick = () => {
  s.jmj = !s.jmj;
  if (!s.jmj) s.mask = 1 << edit;
  refresh();
};
function collection(id, list, base, idx, fn) {
  const el = options($(id), [base, ...list.map((x) => x.name)], idx);
  el.onchange = () => fn(list[el.selectedIndex - 1]);
}
function refresh() {
  lights();
  knobs();
  grid();
  sync();
  collection("combos", db.combos, "Combinations", 0, (x) => {
    if (x) {
      Object.assign(s, x.value);
      focusBeat();
      refresh();
    }
  });
  collection("cards", db.cards, "Factory", s.custom ? -1 : 0, (x) => {
    s.patterns = copy(x?.patterns || original);
    s.custom = !!x;
    refresh();
  });
  if (s.custom) {
    const working = new Option("User • working copy", -1, true, true);
    working.disabled = true;
    $("cards").add(working);
  }
}
function focusBeat() {
  edit = Math.max(0, 31 - Math.clz32(s.mask));
}
$("saveCombo").onclick = () => {
  const name = prompt("Combination name");
  if (!name) return;
  const { bank, mask, jmj } = s;
  db.combos.push({ name, value: { bank, mask, jmj } });
  refresh();
};
$("saveCard").onclick = () => {
  const name = prompt("Pattern Card name");
  if (!name) return;
  db.cards.push({ name, patterns: copy(s.patterns) });
  s.custom = true;
  refresh();
};
$("advTab").onclick = () => {
  advanced = true;
  grid();
};
$("cardTab").onclick = () => {
  advanced = false;
  grid();
};
function dirty() {
  s.custom = true;
  if (!s.mask || !((s.mask >> edit) & 1))
    s.mask = (s.jmj ? s.mask : 0) | (1 << edit);
  refresh();
}
function grid() {
  const g = $("grid"),
    t = $("tools"),
    p = current(),
    len = size();
  g.replaceChildren();
  t.replaceChildren();
  g.className = advanced ? "adv" : "";
  $("advTab").classList.toggle("on", advanced);
  $("cardTab").classList.toggle("on", !advanced);
  function pad(i) {
    const b = button(g, drums[i], null, i === selected);
    b.id = "pad" + i;
    b.className += " pad";
    b.innerHTML = "<b>" + keys[i] + "</b>" + drums[i];
    press(
      b,
      () => {
        selected = i;
        hit(i);
        document
          .querySelectorAll(".pad")
          .forEach((el) => el.classList.toggle("on", el === b));
        if (advanced) controls();
      },
      () => hit(i, 0),
    );
  }
  function controls() {
    g.querySelectorAll("label").forEach((x) => x.remove());
    const voice = s.voices[selected];
    ranges.forEach(([l, min, max], i) => {
      if ([3, 4, 5].includes(i) && !voice[i]) return;
      g.append(param(l, voice, i, i === 4 && selected === 8 ? 2000 : min, max));
    });
    g.append(param("Accent • global", s, "accent", 0.5, 2));
  }
  if (advanced) {
    drums.forEach((_, i) => pad(i));
    controls();
    button(t, "Reset voice", () => {
      s.voices[selected] = defaults().voices[selected];
      refresh();
    });
    return;
  }
  const sel = options(
    document.createElement("select"),
    names
      .slice(10 * s.bank, 10 * s.bank + 10)
      .map((x, i) => "Edit " + "AB"[s.bank] + (i + 1)),
    edit,
  );
  sel.onchange = () => {
    edit = sel.selectedIndex;
    grid();
  };
  const meter = options(document.createElement("select"), meters, p.sig);
  meter.onchange = () => {
    p.sig = meter.selectedIndex;
    dirty();
  };
  t.append(sel, meter);
  button(t, "Clear slot", () => {
    p.notes.fill(0);
    dirty();
  });
  t.insertAdjacentHTML("beforeend", '<div class="spacer"></div>');
  page = Math.floor(page / len) * len;
  for (let j = 0; j < 64; j += len)
    button(
      t,
      j + 1 + "–" + (j + len),
      () => {
        page = j;
        grid();
      },
      j === page,
    );
  g.append(document.createElement("small"));
  for (let j = page; j < page + len; j++)
    g.insertAdjacentHTML(
      "beforeend",
      '<small class="c' + j + '">' + (j + 1) + "</small>",
    );
  for (let i = 0; i < 16; i++) {
    if (i < 15) pad(i);
    else button(g, "Accent");
    for (let j = page; j < page + len; j++) {
      const b = button(
        g,
        "",
        () => {
          p.notes[j] ^= 1 << i;
          dirty();
        },
        (p.notes[j] >> i) & 1,
      );
      b.className += " step c" + j + (j & 4 ? " alt" : "");
      b.style.setProperty(
        "--color",
        ["#ff7440", "#e9ae55", "#68bbb1", "#db8471"][i >> 2],
      );
      b.disabled = !e.enabled(p.sig, j);
      b.ariaLabel = (drums[i] || "Accent") + " " + (j + 1);
    }
  }
}
window.onresize = grid;
const scope = options(
  document.createElement("select"),
  ["All instruments", "Selected pad"],
  0,
);
$("random").append(scope);
const rnd = (n) => Math.floor(Math.random() * n);
["Sound", "Steps", "Rhythm combination"].forEach((label, k) => {
  let prev;
  button($("random"), "⚄ Random " + label, () => {
    const ids = scope.selectedIndex ? [selected] : drums.map((_, i) => i);
    if (!k) {
      const old = copy(s.voices);
      prev = () => ids.forEach((i) => (s.voices[i] = old[i]));
      ids.forEach(
        (i) =>
          (s.voices[i] = s.voices[i].map(
            (v, j) =>
              [
                0.6 + rnd(61) / 100,
                0.25 + rnd(51) / 100,
                0.75 + rnd(56) / 100,
                v ? 0.5 + rnd(111) / 100 : 0,
                v ? (i === 8 ? 4800 : 1800) + rnd(4800) : 0,
                v ? 1400 + rnd(2100) : 0,
                rnd(31) / 100,
              ][j],
          )),
      );
    } else if (k === 1) {
      const p = current(),
        old = p.notes.slice(),
        mask = ids.reduce((m, i) => m | (1 << i), 0);
      prev = () =>
        (p.notes = p.notes.map((v, j) => (v & ~mask) | (old[j] & mask)));
      let n = 0;
      p.notes = p.notes.map((v, j) => {
        if (!e.enabled(p.sig, j)) return v;
        const step = n++,
          beat = [1, 3, 4].includes(p.sig) ? 6 : 8;
        v &= ~mask;
        for (const i of ids) {
          const chance =
            (i === 0 && step % (2 * beat) === 0) ||
            (i === 1 && step % (2 * beat) === beat)
              ? 0.94
              : i === 8 && step % (beat / 2) === 0
                ? 0.8
                : step % 2
                  ? 0.003
                  : ids.length === 1
                    ? 0.24
                    : 0.036;
          if (Math.random() < chance) v |= 1 << i;
        }
        return v;
      });
      dirty();
    } else {
      const { mask, bank, jmj } = s;
      prev = () => {
        Object.assign(s, { mask, bank, jmj });
        focusBeat();
      };
      s.jmj = true;
      s.mask = 0;
      const count = 2 + rnd(3);
      while (s.mask.toString(2).split("1").length <= count)
        s.mask |= 1 << rnd(10);
      focusBeat();
    }
    undo.disabled = false;
    refresh();
  });
  const undo = button($("random"), "↶ Undo", () => {
    prev();
    undo.disabled = true;
    refresh();
  });
  undo.disabled = true;
});
document.addEventListener("change", (ev) => {
  if (ev.target.matches("select")) ev.target.blur();
});
window.addEventListener("blur", () => send({ hit: [13, 0] }));
focusBeat();
refresh();
function modal(title) {
  article.innerHTML = "<h2>" + title + "</h2><hr>";
  dialog.showModal();
}
function checkPatterns(p) {
  return (
    Array.isArray(p) &&
    p.length === 20 &&
    p.every(
      (x) =>
        Number.isInteger(x.sig) &&
        meters[x.sig] &&
        Array.isArray(x.notes) &&
        x.notes.length === 64 &&
        x.notes.every((n) => Number.isInteger(n) && n >= 0 && n <= 65535),
    )
  );
}
function valid(x) {
  const inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  return (
    checkPatterns(x.patterns) &&
    [0, 1].includes(x.bank) &&
    Number.isInteger(x.mask) &&
    inRange(x.mask, 0, 1023) &&
    typeof x.jmj === "boolean" &&
    (x.jmj || (x.mask && !(x.mask & (x.mask - 1)))) &&
    inRange(x.bpm, 1, 240) &&
    Number.isInteger(x.bpm) &&
    inRange(x.volume, 0, 4) &&
    inRange(x.balance, 0, 1) &&
    inRange(x.accent, 0.5, 2) &&
    Array.isArray(x.voices) &&
    x.voices.length === 15 &&
    x.voices.every(
      (v, i) =>
        Array.isArray(v) &&
        v.length === 7 &&
        v.every((n, j) =>
          [3, 4, 5].includes(j) && !defaults().voices[i][j]
            ? n === 0
            : inRange(
                n,
                i === 8 && j === 4 ? 2000 : ranges[j][1],
                ranges[j][2],
              ),
        ),
    )
  );
}
$("files").onclick = () => {
  modal("Import / Export");
  for (const kind of ["Loop", "Kit", "Stems", "MIDI", "Card", "Preset"]) {
    const b = button(article, "Export " + kind, async () => {
      b.disabled = true;
      try {
        const snapshot = copy(s);
        if (kind === "MIDI") download("FYUB.mid", midiFile(module, snapshot));
        else if (["Card", "Preset"].includes(kind))
          download(
            kind + ".json",
            JSON.stringify(kind === "Card" ? { patterns: s.patterns } : s),
          );
        else
          download(
            kind + (kind === "Loop" ? ".wav" : ".zip"),
            await renderFile(module, snapshot, kind),
          );
      } catch (err) {
        alert(err);
      } finally {
        b.disabled = false;
      }
    });
  }
  article.insertAdjacentHTML(
    "beforeend",
    '<hr>Import Card / Preset / MIDI<br><input type="file" accept=".json,.mid,.midi"><p>MIDI → current edit slot, one cycle. Audio → 44.1 kHz stereo. External clock → displayed BPM.</p>',
  );
  article.querySelector("input").onchange = async (ev) => {
    const f = ev.target.files[0];
    if (!f) return;
    try {
      if (/\.midi?$/i.test(f.name)) {
        const { pattern, bpm } = readMidi(
          new Uint8Array(await f.arrayBuffer()),
          e,
          current().sig,
        );
        current().notes = pattern;
        if (bpm) s.bpm = Math.min(240, bpm);
        dirty();
      } else {
        const x = JSON.parse(await f.text());
        if (x.voices && valid(x)) {
          s = { ...x, external: false };
          focusBeat();
        } else if (!x.voices && checkPatterns(x.patterns)) {
          s.patterns = x.patterns;
          db.cards.push({ name: f.name, patterns: copy(x.patterns) });
        } else throw Error("Invalid card or preset");
        s.custom = true;
        refresh();
      }
      dialog.close();
    } catch (err) {
      alert(err);
    }
  };
};
let output,
  stamp = 0,
  period = 0;
function clockOut(start = true) {
  clearInterval(clockTimer);
  if (!output || s.external) return;
  if (start) output.send([run ? 250 : 252]);
  if (!run) return;
  let next = performance.now();
  clockTimer = setInterval(() => {
    const now = performance.now();
    if (next < now - 50) next = now;
    while (next < now + 10) {
      output.send([248], next);
      next += 2500 / s.bpm;
    }
  }, 5);
}
function receive({ data: [cmd, n, v], timeStamp }) {
  if (cmd === 248 && s.external) {
    if (stamp && timeStamp - stamp > 4 && timeStamp - stamp < 500) {
      period = period
        ? 0.9 * period + 0.1 * (timeStamp - stamp)
        : timeStamp - stamp;
      const bpm = Math.min(240, Math.round(2500 / period));
      if (s.bpm !== bpm) {
        s.bpm = bpm;
        knobs();
      }
    }
    stamp = timeStamp;
    send({ clock: true });
    return;
  }
  if (cmd === 250 || cmd === 251 || cmd === 252) {
    if (cmd === 250 && run) play(false);
    play(cmd !== 252);
    return;
  }
  const type = cmd >> 4;
  if (type === 11 && (n === 120 || n === 123)) return $("panic").click();
  if (type !== 11 && type !== 9 && type !== 8) return;
  const cc = type === 11,
    key = (cc ? "cc" : "note") + n;
  if (learn != null && (cc || (type === 9 && v))) {
    db.learn[key] = learn;
    learn = null;
    sync();
    dialog.close();
    return;
  }
  const target = db.learn[key] ?? (!cc ? notes.indexOf(n) : -1);
  if (target < 0) return;
  if (type === 8 && target >= 15) return;
  if (target < 15) hit(target, type === 8 ? 0 : v);
  else if (target < 21) {
    const input = $("knobs").querySelectorAll("input")[target - 15];
    input.value = +input.min + (v / 127) * (input.max - input.min);
    input.oninput();
  } else if (type !== 8 && v) target === 31 ? play(!run) : choose(target - 21);
}
dialog.onclose = () => (learn = null);
$("midi").onclick = async () => {
  modal("MIDI");
  if (!navigator.requestMIDIAccess) {
    article.append("Web MIDI unavailable");
    return;
  }
  try {
    midiAccess ??= await navigator.requestMIDIAccess();
    for (const input of midiAccess.inputs.values())
      input.onmidimessage = receive;
    const outputs = [...midiAccess.outputs.values()];
    const ports = options(
      document.createElement("select"),
      ["Clock out off", ...outputs.map((x) => x.name)],
      outputs.indexOf(output) + 1,
    );
    ports.onchange = () => {
      output?.send([252]);
      output = outputs[ports.selectedIndex - 1];
      clockOut();
    };
    article.append(midiAccess.inputs.size + " inputs ", ports);
    const clock = button(
      article,
      s.external ? "External Clock" : "Internal Clock",
      () => {
        play(false);
        s.external = !s.external;
        sync();
        clock.textContent = s.external ? "External Clock" : "Internal Clock";
      },
    );
    article.insertAdjacentHTML("beforeend", "<hr>Learn note / CC<br>");
    const pick = options(
      document.createElement("select"),
      [
        ...drums,
        ...panel.map((x) => x[0]),
        ...names.slice(0, 10).map((_, i) => "Button " + (i + 1)),
        "Start / Stop",
      ],
      selected,
    );
    article.append(pick);
    const b = button(article, "Learn", () => {
      learn = pick.selectedIndex;
      b.textContent = "Listening…";
    });
    button(article, "Clear mappings", () => {
      db.learn = {};
      sync();
      dialog.close();
    });
  } catch (err) {
    article.append(String(err));
  }
};
