import { engine } from "./engine.js";
class Pops extends AudioWorkletProcessor {
  constructor({ processorOptions: module }) {
    super();
    let ticks = 0,
      div = 3;
    this.dsp = engine(module, sampleRate);
    this.port.onmessage = ({ data: m }) => {
      if (m.reset) this.dsp = engine(module, sampleRate);
      if (m.s) {
        const steps = this.dsp.set(m.s, m.run);
        if (steps) div = 24 / steps;
        if (!m.run) ticks = 0;
        this.run = m.run;
      }
      if (m.hit) this.dsp.e.hit(...m.hit);
      if (m.clock && this.run && ticks++ % div === 0) this.dsp.e.tick();
      if ("rec" in m) {
        this.rec = m.rec;
        if (!m.rec) this.port.postMessage("done");
      }
    };
  }
  process(_, [[l, r]]) {
    const pcm = this.dsp.render(l.length);
    for (let i = 0; i < l.length; i++) {
      l[i] = pcm[2 * i] / 32768;
      r[i] = pcm[2 * i + 1] / 32768;
    }
    if (this.rec) this.port.postMessage(pcm.slice(0, l.length * 2));
    const h = this.dsp.e.head();
    if (this.run && h !== this.h) this.port.postMessage(h);
    this.h = this.run ? h : -1;
    return true;
  }
}
registerProcessor("pops", Pops);
